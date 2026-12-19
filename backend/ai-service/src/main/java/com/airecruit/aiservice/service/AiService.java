package com.airecruit.aiservice.service;

import com.airecruit.aiservice.client.CandidateClient;
import com.airecruit.aiservice.client.JobClient;
import com.airecruit.aiservice.domain.CvAnalysis;
import com.airecruit.aiservice.domain.MatchResult;
import com.airecruit.aiservice.dto.AiDtos;
import com.airecruit.aiservice.exception.ApiException;
import com.airecruit.aiservice.repo.CvAnalysisRepository;
import com.airecruit.aiservice.repo.MatchResultRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AiService {
    private static final Logger log = LoggerFactory.getLogger(AiService.class);
    private final GroqClient groqClient;
    private final PromptTemplates prompts;
    private final CandidateClient candidateClient;
    private final JobClient jobClient;
    private final CvAnalysisRepository cvAnalysisRepository;
    private final MatchResultRepository matchResultRepository;
    private final ObjectMapper mapper;
    private final String internalApiKey;
    private final String model;

    public AiService(GroqClient groqClient, PromptTemplates prompts, CandidateClient candidateClient, JobClient jobClient,
                     CvAnalysisRepository cvAnalysisRepository, MatchResultRepository matchResultRepository,
                     ObjectMapper mapper, @Value("${app.internal-api-key}") String internalApiKey,
                     @Value("${app.groq.model}") String model) {
        this.groqClient = groqClient;
        this.prompts = prompts;
        this.candidateClient = candidateClient;
        this.jobClient = jobClient;
        this.cvAnalysisRepository = cvAnalysisRepository;
        this.matchResultRepository = matchResultRepository;
        this.mapper = mapper;
        this.internalApiKey = internalApiKey;
        this.model = model;
    }

    @Transactional
    public AiDtos.CvAnalysisResponse analyzeCv(UUID candidateId, UUID cvDocumentId) {
        return analyzeCv(candidateId, cvDocumentId, false);
    }

    @Transactional
    public AiDtos.CvAnalysisResponse analyzeCv(UUID candidateId, UUID cvDocumentId, boolean force) {
        if (!force) {
            AiDtos.CvAnalysisResponse cached = findCompletedAnalysis(candidateId, cvDocumentId);
            if (cached != null) return cached;
        }

        String text;
        try {
            text = cvDocumentId == null
                    ? candidateClient.latestCvText(internalApiKey, candidateId).get("text")
                    : candidateClient.cvTextById(internalApiKey, cvDocumentId).get("text");
        } catch (Exception e) {
            saveFailedCvAnalysis(candidateId, cvDocumentId, "Candidate service unavailable or CV not found");
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Could not retrieve CV text for analysis");
        }
        if (text == null || text.isBlank()) {
            saveFailedCvAnalysis(candidateId, cvDocumentId, "No CV text available");
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "No meaningful CV text available for analysis");
        }

        try {
            String raw = groqClient.complete(prompts.cvAnalysis(text));
            AiDtos.CvAnalysisResponse result = parseCvAnalysis(raw);
            CvAnalysis entity = new CvAnalysis();
            entity.setCandidateId(candidateId);
            entity.setCvDocumentId(cvDocumentId);
            entity.setStatus("COMPLETED");
            entity.setResultJson(raw);
            entity.setModel(model);
            entity.setPromptVersion(PromptTemplates.CV_VERSION);
            cvAnalysisRepository.save(entity);
            return result;
        } catch (ApiException e) {
            saveFailedCvAnalysis(candidateId, cvDocumentId, e.getMessage());
            throw e;
        }
    }

    @Transactional(readOnly = true)
    public AiDtos.CvAnalysisResponse latestAnalysis(UUID candidateId) {
        var analyses = cvAnalysisRepository.findByCandidateIdOrderByCreatedAtDesc(candidateId);
        if (analyses.isEmpty() || !"COMPLETED".equals(analyses.get(0).getStatus())) {
            throw new ApiException(HttpStatus.NOT_FOUND, "No completed CV analysis found");
        }
        try {
            return mapper.treeToValue(mapper.readTree(analyses.get(0).getResultJson()), AiDtos.CvAnalysisResponse.class);
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Stored analysis could not be read");
        }
    }

    @Transactional
    public AiDtos.MatchResponse match(UUID jobId, UUID candidateId) {
        return match(jobId, candidateId, null, "INTERNAL");
    }

    @Transactional
    public AiDtos.MatchResponse match(UUID jobId, UUID candidateId, UUID userId, String role) {
        Map<String, Object> job = fetchJob(jobId);
        if (!"INTERNAL".equals(role) && !"ADMIN".equals(role)) {
            Object recruiterId = job.get("recruiterId");
            if (userId == null || recruiterId == null || !userId.toString().equals(recruiterId.toString())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Not your job offer");
            }
        }
        return performMatch(jobId, job, candidateId);
    }

    private AiDtos.MatchResponse performMatch(UUID jobId, Map<String, Object> job, UUID candidateId) {
        Map<String, Object> candidate = fetchCandidate(candidateId);
        String jobJson = writeJson(job);
        String candidateJson = writeJson(candidate);

        String raw = groqClient.complete(prompts.match(jobJson, candidateJson));
        AiDtos.MatchResponse result = parseMatch(raw);

        MatchResult entity = new MatchResult();
        entity.setJobId(jobId);
        entity.setCandidateId(candidateId);
        entity.setScore(result.score());
        entity.setResultJson(raw);
        entity.setExplanation(result.explanation());
        entity.setModel(model);
        entity.setPromptVersion(PromptTemplates.MATCH_VERSION);
        matchResultRepository.save(entity);
        return result;
    }

    @Transactional(readOnly = true)
    public List<AiDtos.Recommendation> recommendations(UUID jobId, UUID userId, String role) {
        Map<String, Object> job = fetchJob(jobId);
        if (!"ADMIN".equals(role)) {
            Object recruiterId = job.get("recruiterId");
            if (recruiterId == null || !userId.toString().equals(recruiterId.toString())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Not your job offer");
            }
        }
        return matchResultRepository.findByJobIdOrderByScoreDesc(jobId).stream().map(mr -> {
            String name = "";
            try {
                JsonNode node = mapper.readTree(mr.getResultJson());
                name = node.has("candidateName") ? node.get("candidateName").asText("") : "";
            } catch (Exception ignored) {}
            List<String> matched = new ArrayList<>();
            List<String> missing = new ArrayList<>();
            try {
                JsonNode node = mapper.readTree(mr.getResultJson());
                matched = toStringList(node.path("matchedSkills"));
                missing = toStringList(node.path("missingSkills"));
            } catch (Exception ignored) {}
            return new AiDtos.Recommendation(mr.getCandidateId(), name, mr.getScore(), matched, missing, mr.getExplanation());
        }).toList();
    }

    @Transactional
    public AiDtos.GenerateDescriptionResponse generateDescription(AiDtos.GenerateDescriptionRequest req) {
        String raw = groqClient.complete(prompts.generateDescription(req));
        try {
            JsonNode node = parseJsonObject(raw);
            return new AiDtos.GenerateDescriptionResponse(
                    text(node, "description"),
                    toStringList(node.path("responsibilities")),
                    toStringList(node.path("requirements")),
                    text(node, "suggestedExperience"),
                    text(node, "improvedDescription"));
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Invalid AI response for job description generation");
        }
    }

    @Transactional
    public AiDtos.GenerateDescriptionResponse improveDescription(AiDtos.ImproveDescriptionRequest req) {
        String raw = groqClient.complete(prompts.improveDescription(req.description()));
        try {
            JsonNode node = parseJsonObject(raw);
            return new AiDtos.GenerateDescriptionResponse(text(node, "improvedDescription"), List.of(), List.of(), "", "");
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Invalid AI response for job description improvement");
        }
    }

    private Map<String, Object> fetchJob(UUID jobId) {
        try {
            return jobClient.job(internalApiKey, jobId);
        } catch (Exception e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Job service unavailable");
        }
    }

    private Map<String, Object> fetchCandidate(UUID candidateId) {
        try {
            Map<String, Object> profile = candidateClient.profile(internalApiKey, candidateId);
            Map<String, Object> enriched = new java.util.LinkedHashMap<>(profile);
            try {
                enriched.put("cvText", candidateClient.latestCvText(internalApiKey, candidateId).get("text"));
            } catch (Exception ignored) {
                enriched.put("cvText", "");
            }
            return enriched;
        } catch (Exception e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Candidate service unavailable");
        }
    }

    private AiDtos.CvAnalysisResponse findCompletedAnalysis(UUID candidateId, UUID cvDocumentId) {
        for (CvAnalysis analysis : cvAnalysisRepository.findByCandidateIdOrderByCreatedAtDesc(candidateId)) {
            if (!"COMPLETED".equals(analysis.getStatus())) continue;
            if (cvDocumentId != null && !cvDocumentId.equals(analysis.getCvDocumentId())) continue;
            if (!model.equals(analysis.getModel()) || !PromptTemplates.CV_VERSION.equals(analysis.getPromptVersion())) continue;
            if (analysis.getResultJson() == null || analysis.getResultJson().isBlank()) continue;
            try {
                return mapper.treeToValue(mapper.readTree(analysis.getResultJson()), AiDtos.CvAnalysisResponse.class);
            } catch (Exception ignored) {
                // Malformed stored JSON is treated as a cache miss.
            }
        }
        return null;
    }

    private void saveFailedCvAnalysis(UUID candidateId, UUID cvDocumentId, String message) {
        try {
            CvAnalysis entity = new CvAnalysis();
            entity.setCandidateId(candidateId);
            entity.setCvDocumentId(cvDocumentId);
            entity.setStatus("FAILED");
            entity.setErrorMessage(message == null ? "unknown" : message.substring(0, Math.min(500, message.length())));
            entity.setModel(model);
            entity.setPromptVersion(PromptTemplates.CV_VERSION);
            cvAnalysisRepository.save(entity);
        } catch (Exception e) {
            log.warn("Could not persist failed CV analysis: {}", e.getMessage());
        }
    }

    private String writeJson(Object value) {
        try { return mapper.writeValueAsString(value); }
        catch (Exception e) { return "{}"; }
    }

    private JsonNode parseJsonObject(String raw) {
        if (raw == null || raw.isBlank()) throw new ApiException(HttpStatus.BAD_GATEWAY, "Empty AI response");
        String cleaned = raw.trim();
        if (cleaned.startsWith("```")) {
            cleaned = cleaned.replaceAll("^```(?:json)?", "").replaceAll("```$", "").trim();
        }
        try {
            JsonNode node = mapper.readTree(cleaned);
            if (node == null || !node.isObject()) throw new IllegalArgumentException("not an object");
            return node;
        } catch (Exception e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Invalid AI JSON response");
        }
    }

    private AiDtos.CvAnalysisResponse parseCvAnalysis(String raw) {
        JsonNode node = parseJsonObject(raw);
        return new AiDtos.CvAnalysisResponse(
                text(node, "fullName"), text(node, "professionalTitle"), text(node, "summary"),
                toStringList(node.path("skills")), toExperiences(node.path("experience")),
                toEducations(node.path("education")), toStringList(node.path("languages")),
                toStringList(node.path("certifications")), toStringList(node.path("suggestions")));
    }

    private List<AiDtos.Experience> toExperiences(JsonNode node) {
        List<AiDtos.Experience> values = new ArrayList<>();
        if (node != null && node.isArray()) {
            node.forEach(v -> values.add(new AiDtos.Experience(
                    text(v, "company"), text(v, "position"), text(v, "period"), text(v, "description"))));
        }
        return values;
    }

    private List<AiDtos.Education> toEducations(JsonNode node) {
        List<AiDtos.Education> values = new ArrayList<>();
        if (node != null && node.isArray()) {
            node.forEach(v -> values.add(new AiDtos.Education(
                    text(v, "school"), text(v, "degree"), text(v, "field"), text(v, "period"))));
        }
        return values;
    }

    private AiDtos.MatchResponse parseMatch(String raw) {
        JsonNode node = parseJsonObject(raw);
        int score = node.path("score").asInt(-1);
        if (score < 0 || score > 100) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "AI returned an invalid compatibility score");
        }
        return new AiDtos.MatchResponse(score, toStringList(node.path("matchedSkills")),
                toStringList(node.path("missingSkills")), toStringList(node.path("strengths")),
                toStringList(node.path("gaps")), text(node, "explanation"));
    }

    private String text(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isMissingNode() || value.isNull() ? "" : value.asText("");
    }

    private List<String> toStringList(JsonNode node) {
        List<String> values = new ArrayList<>();
        if (node != null && node.isArray()) {
            node.forEach(v -> values.add(v.asText("")));
        }
        return values;
    }
}
