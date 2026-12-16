package com.airecruit.jobservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class JobDtos {
    public record JobRequest(
            @NotBlank String companyName,
            @NotBlank String title,
            @NotBlank String description,
            String location,
            String workMode,
            String employmentType,
            BigDecimal minSalary,
            BigDecimal maxSalary,
            String currency,
            Integer minExperienceYears,
            String educationLevel,
            Instant applicationDeadline,
            List<String> requiredSkills,
            List<String> categories) {}

    public record JobResponse(
            UUID id,
            UUID recruiterId,
            String companyName,
            String title,
            String description,
            String location,
            String workMode,
            String employmentType,
            BigDecimal minSalary,
            BigDecimal maxSalary,
            String currency,
            Integer minExperienceYears,
            String educationLevel,
            String status,
            Instant applicationDeadline,
            Instant publishedAt,
            Instant createdAt,
            List<String> requiredSkills,
            List<String> categories) {}

    public record MessageResponse(String message) {}
}
