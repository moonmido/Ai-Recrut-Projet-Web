package com.airecruit.aiservice.service;

import com.airecruit.aiservice.dto.AiDtos;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class PromptTemplates {
    public static final String CV_VERSION = "cv-analysis-v1";
    public static final String MATCH_VERSION = "match-v1";
    public static final String JD_VERSION = "job-description-v1";

    private static final String RULES = """
            You are an impartial recruitment assistant. Never infer or use protected characteristics
            (age, gender, religion, ethnicity, nationality, disability, marital status).
            Do not invent qualifications. If information is absent, use empty arrays/blank strings.
            Return ONLY valid JSON matching the requested schema. No markdown, no code fences, no extra text.
            Any score must be between 0 and 100 and treated as decision support only.
            """;

    public String cvAnalysis(String cvText) {
        return RULES + """
                Extract structured information from the CV text below.
                Schema:
                {
                  "fullName": "string",
                  "professionalTitle": "string",
                  "summary": "string",
                  "skills": ["string"],
                  "experience": [{"company":"string","position":"string","period":"string","description":"string"}],
                  "education": [{"school":"string","degree":"string","field":"string","period":"string"}],
                  "languages": ["string"],
                  "certifications": ["string"],
                  "suggestions": ["string"]
                }
                CV text:
                """ + truncate(cvText, 24000);
    }

    public String match(String jobJson, String candidateJson) {
        return RULES + """
                Evaluate candidate-job compatibility using only the provided data.
                Consider technical skills, experience level, education, preferences, languages, location and work mode.
                Do not use protected characteristics.
                Schema:
                {
                  "score": 0,
                  "candidateName": "string",
                  "matchedSkills": ["string"],
                  "missingSkills": ["string"],
                  "strengths": ["string"],
                  "gaps": ["string"],
                  "explanation": "string"
                }
                Job (JSON):
                """ + truncate(jobJson, 12000) + "\nCandidate (JSON):\n" + truncate(candidateJson, 12000);
    }

    public String generateDescription(AiDtos.GenerateDescriptionRequest req) {
        String inputs = "title=" + req.title() + "; company=" + nullToEmpty(req.companyName())
                + "; location=" + nullToEmpty(req.location()) + "; workMode=" + nullToEmpty(req.workMode())
                + "; skills=" + (req.requiredSkills() == null ? "" : String.join(", ", req.requiredSkills()))
                + "; minExperienceYears=" + (req.minExperienceYears() == null ? 0 : req.minExperienceYears())
                + "; educationLevel=" + nullToEmpty(req.educationLevel());
        return RULES + """
                Generate a professional job description from structured inputs.
                The recruiter must review and approve before publishing.
                Schema:
                {
                  "description": "string",
                  "responsibilities": ["string"],
                  "requirements": ["string"],
                  "suggestedExperience": "string"
                }
                Inputs:
                """ + truncate(inputs, 8000);
    }

    public String improveDescription(String description) {
        return RULES + """
                Improve the job description: clear, inclusive, specific, free of protected or biased language.
                Schema: {"improvedDescription": "string", "suggestions": ["string"]}
                Description:
                """ + truncate(description, 16000);
    }

    private String nullToEmpty(String value) { return value == null ? "" : value; }

    private String truncate(String value, int max) {
        if (value == null) return "";
        return value.length() <= max ? value : value.substring(0, max);
    }
}
