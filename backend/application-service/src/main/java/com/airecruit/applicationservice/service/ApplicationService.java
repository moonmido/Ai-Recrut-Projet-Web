package com.airecruit.applicationservice.service;

import com.airecruit.applicationservice.client.AiClient;
import com.airecruit.applicationservice.client.JobClient;
import com.airecruit.applicationservice.domain.Application;
import com.airecruit.applicationservice.domain.StatusHistory;
import com.airecruit.applicationservice.dto.ApplicationDtos;
import com.airecruit.applicationservice.exception.ApiException;
import com.airecruit.applicationservice.repo.ApplicationRepository;
import com.airecruit.applicationservice.repo.StatusHistoryRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class ApplicationService {
    private final ApplicationRepository applicationRepository;
    private final StatusHistoryRepository historyRepository;
    private final JobClient jobClient;
    private final AiClient aiClient;
    private final StatusTransitionValidator transitionValidator;
    private final String internalApiKey;

    public ApplicationService(ApplicationRepository applicationRepository, StatusHistoryRepository historyRepository,
                              JobClient jobClient, AiClient aiClient, StatusTransitionValidator transitionValidator,
                              @Value("${app.internal-api-key}") String internalApiKey) {
        this.applicationRepository = applicationRepository;
        this.historyRepository = historyRepository;
        this.jobClient = jobClient;
        this.aiClient = aiClient;
        this.transitionValidator = transitionValidator;
        this.internalApiKey = internalApiKey;
    }

    @Transactional
    public ApplicationDtos.ApplicationResponse apply(UUID candidateId, String role, ApplicationDtos.ApplyRequest req) {
        if (!"CANDIDATE".equals(role)) throw new ApiException(HttpStatus.FORBIDDEN, "Only candidates can apply");
        if (applicationRepository.existsByJobIdAndCandidateId(req.jobId(), candidateId)) {
            throw new ApiException(HttpStatus.CONFLICT, "You already applied for this job");
        }

        Map<String, Object> job = verifyJob(req.jobId());
        boolean published = Boolean.TRUE.equals(job.get("published"));
        boolean open = Boolean.TRUE.equals(job.get("open"));
        if (!published || !open) throw new ApiException(HttpStatus.BAD_REQUEST, "Job is not open for applications");
        Object deadlineObj = job.get("deadline");
        if (deadlineObj != null && Instant.parse(deadlineObj.toString()).isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Application deadline passed");
        }

        Application app = new Application();
        app.setJobId(req.jobId());
        app.setCandidateId(candidateId);
        app.setRecruiterId(UUID.fromString(job.get("recruiterId").toString()));
        app.setCoverLetter(req.coverLetter());
        app.setCvDocumentId(req.cvDocumentId());
        app.setStatus("PENDING");
        app.setAiMatchStatus("PENDING");
        applicationRepository.save(app);
        addHistory(app, null, "PENDING", candidateId, "Application submitted");

        // Request AI match (graceful failure: application already saved)
        try {
            ApplicationDtos.MatchResponse match = aiClient.match(internalApiKey,
                    new ApplicationDtos.MatchRequest(req.jobId(), candidateId));
            if (match != null && match.score() != null) {
                int score = Math.max(0, Math.min(100, match.score()));
                app.setAiMatchScore(score);
                app.setAiMatchSummary(match.explanation());
                app.setAiMatchStatus("COMPLETED");
                applicationRepository.save(app);
            }
        } catch (Exception e) {
            app.setAiMatchStatus("UNAVAILABLE");
            applicationRepository.save(app);
        }
        return toResponse(app);
    }

    @Transactional(readOnly = true)
    public Page<ApplicationDtos.ApplicationResponse> myApplications(UUID candidateId, Pageable pageable) {
        return applicationRepository.findByCandidateId(candidateId, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<ApplicationDtos.ApplicationResponse> recruiterApplications(UUID recruiterId, Pageable pageable) {
        return applicationRepository.findByRecruiterId(recruiterId, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<ApplicationDtos.ApplicationResponse> forJob(UUID jobId, UUID userId, String role) {
        return applicationRepository.findByJobId(jobId).stream()
                .filter(a -> canAccess(a, userId, role))
                .map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ApplicationDtos.ApplicationResponse get(UUID id, UUID userId, String role) {
        Application app = requireApplication(id);
        if (!canAccess(app, userId, role)) throw new ApiException(HttpStatus.FORBIDDEN, "Access denied");
        return toResponse(app);
    }

    @Transactional
    public ApplicationDtos.ApplicationResponse updateStatus(UUID id, UUID userId, String role, ApplicationDtos.StatusRequest req) {
        Application app = requireApplication(id);
        String newStatus = req.status() == null ? "" : req.status().trim().toUpperCase();
        if (!transitionValidator.isValidStatus(newStatus)) throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid status");

        if ("CANDIDATE".equals(role)) {
            if (!app.getCandidateId().equals(userId)) throw new ApiException(HttpStatus.FORBIDDEN, "Access denied");
            if (!"WITHDRAWN".equals(newStatus)) throw new ApiException(HttpStatus.FORBIDDEN, "Candidates may only withdraw applications");
        } else if ("RECRUITER".equals(role)) {
            if (!app.getRecruiterId().equals(userId)) throw new ApiException(HttpStatus.FORBIDDEN, "Not your application");
        } else if (!"ADMIN".equals(role)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Access denied");
        }

        String old = app.getStatus();
        transitionValidator.validate(old, newStatus);
        app.setStatus(newStatus);
        applicationRepository.save(app);
        addHistory(app, old, newStatus, userId, req.note());
        return toResponse(app);
    }

    @Transactional(readOnly = true)
    public List<ApplicationDtos.StatusHistoryResponse> history(UUID id, UUID userId, String role) {
        Application app = requireApplication(id);
        if (!canAccess(app, userId, role)) throw new ApiException(HttpStatus.FORBIDDEN, "Access denied");
        return historyRepository.findByApplicationIdOrderByChangedAtDesc(id).stream().map(h ->
                new ApplicationDtos.StatusHistoryResponse(h.getId(), h.getOldStatus(), h.getNewStatus(), h.getChangedBy(), h.getNote(), h.getChangedAt())).toList();
    }

    @Transactional(readOnly = true)
    public Application requireApplicationEntity(UUID id) { return requireApplication(id); }

    private Application requireApplication(UUID id) {
        return applicationRepository.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Application not found"));
    }

    private boolean canAccess(Application app, UUID userId, String role) {
        if ("ADMIN".equals(role)) return true;
        if ("CANDIDATE".equals(role)) return app.getCandidateId().equals(userId);
        if ("RECRUITER".equals(role)) return app.getRecruiterId().equals(userId);
        return false;
    }

    private Map<String, Object> verifyJob(UUID jobId) {
        try {
            return jobClient.verify(internalApiKey, jobId);
        } catch (Exception e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Job service unavailable. Try again later.");
        }
    }

    private void addHistory(Application app, String oldStatus, String newStatus, UUID changedBy, String note) {
        StatusHistory h = new StatusHistory();
        h.setApplicationId(app.getId());
        h.setOldStatus(oldStatus);
        h.setNewStatus(newStatus);
        h.setChangedBy(changedBy);
        h.setNote(note);
        historyRepository.save(h);
    }

    private ApplicationDtos.ApplicationResponse toResponse(Application a) {
        return new ApplicationDtos.ApplicationResponse(a.getId(), a.getJobId(), a.getCandidateId(), a.getRecruiterId(),
                a.getStatus(), a.getCoverLetter(), a.getCvDocumentId(), a.getAiMatchScore(), a.getAiMatchSummary(),
                a.getAiMatchStatus(), a.getAppliedAt(), a.getUpdatedAt());
    }
}
