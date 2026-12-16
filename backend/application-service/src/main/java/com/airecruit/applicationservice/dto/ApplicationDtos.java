package com.airecruit.applicationservice.dto;

import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class ApplicationDtos {
    public record ApplyRequest(@NotNull UUID jobId, String coverLetter, UUID cvDocumentId) {}
    public record StatusRequest(@NotNull String status, String note) {}

    public record ApplicationResponse(
            UUID id,
            UUID jobId,
            UUID candidateId,
            UUID recruiterId,
            String status,
            String coverLetter,
            UUID cvDocumentId,
            Integer aiMatchScore,
            String aiMatchSummary,
            String aiMatchStatus,
            Instant appliedAt,
            Instant updatedAt) {}

    public record StatusHistoryResponse(UUID id, String oldStatus, String newStatus, UUID changedBy, String note, Instant changedAt) {}

    public record JobVerification(boolean exists, boolean published, boolean open, java.time.Instant deadline, UUID recruiterId, String title) {}
    public record MatchRequest(UUID jobId, UUID candidateId) {}
    public record MatchResponse(Integer score, String explanation) {}
    public record MessageResponse(String message) {}
}
