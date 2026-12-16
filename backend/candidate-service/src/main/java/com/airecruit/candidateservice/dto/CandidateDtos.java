package com.airecruit.candidateservice.dto;

import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class CandidateDtos {
    public record ProfileUpdateRequest(
            @Size(max = 200) String fullName,
            @Size(max = 200) String professionalTitle,
            String summary,
            @Size(max = 50) String phone,
            @Size(max = 200) String location,
            Integer yearsExperience,
            String preferredJobType,
            String preferredWorkMode,
            String preferredLocation,
            String linkedinUrl,
            String githubUrl,
            String portfolioUrl) {}

    public record EducationRequest(String school, String degree, String field, String startDate, String endDate, String description) {}
    public record ExperienceRequest(String company, String position, String location, String startDate, String endDate, Boolean current, String description) {}
    public record SkillRequest(@jakarta.validation.constraints.NotBlank String skill, String level) {}
    public record LanguageRequest(@jakarta.validation.constraints.NotBlank String language, String proficiency) {}
    public record CertificationRequest(@jakarta.validation.constraints.NotBlank String name, String issuer, String issueYear, String url) {}

    public record EducationResponse(UUID id, String school, String degree, String field, String startDate, String endDate, String description) {}
    public record ExperienceResponse(UUID id, String company, String position, String location, String startDate, String endDate, Boolean current, String description) {}
    public record SkillResponse(UUID id, String skill, String level) {}
    public record LanguageResponse(UUID id, String language, String proficiency) {}
    public record CertificationResponse(UUID id, String name, String issuer, String issueYear, String url) {}

    public record ProfileResponse(
            UUID id,
            String fullName,
            String professionalTitle,
            String summary,
            String phone,
            String location,
            Integer yearsExperience,
            String preferredJobType,
            String preferredWorkMode,
            String preferredLocation,
            String linkedinUrl,
            String githubUrl,
            String portfolioUrl,
            Integer profileCompletion,
            List<EducationResponse> educations,
            List<ExperienceResponse> experiences,
            List<SkillResponse> skills,
            List<LanguageResponse> languages,
            List<CertificationResponse> certifications) {}

    public record CvDocumentResponse(UUID id, UUID candidateId, String originalFileName, String contentType, long sizeBytes, Instant uploadedAt) {}
    public record InternalInitRequest(UUID userId, String email, String fullName) {}
    public record MessageResponse(String message) {}
}
