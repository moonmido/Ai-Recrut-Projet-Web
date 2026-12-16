package com.airecruit.aiservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public class AiDtos {
    public record CvAnalysisRequest(UUID cvDocumentId, String text) {}
    public record AnalyzeFromCvRequest(UUID cvDocumentId) {}
    public record Experience(String company, String position, String period, String description) {}
    public record Education(String school, String degree, String field, String period) {}
    public record CvAnalysisResponse(
            String fullName,
            String professionalTitle,
            String summary,
            List<String> skills,
            List<Experience> experience,
            List<Education> education,
            List<String> languages,
            List<String> certifications,
            List<String> suggestions) {}

    public record MatchRequest(@NotNull UUID jobId, @NotNull UUID candidateId) {}
    public record MatchResponse(
            int score,
            List<String> matchedSkills,
            List<String> missingSkills,
            List<String> strengths,
            List<String> gaps,
            String explanation) {}

    public record Recommendation(UUID candidateId, String candidateName, int score, List<String> matchedSkills,
                                  List<String> missingSkills, String explanation) {}

    public record GenerateDescriptionRequest(
            @NotBlank String title,
            String companyName,
            String location,
            String workMode,
            List<String> requiredSkills,
            Integer minExperienceYears,
            String educationLevel) {}

    public record GenerateDescriptionResponse(String description, List<String> responsibilities, List<String> requirements,
                                              String suggestedExperience, String improvedDescription) {}

    public record ImproveDescriptionRequest(@NotBlank String description) {}
    public record MessageResponse(String message) {}
    public record TokenUsage(Integer promptTokens, Integer completionTokens, Integer totalTokens) {}
}
