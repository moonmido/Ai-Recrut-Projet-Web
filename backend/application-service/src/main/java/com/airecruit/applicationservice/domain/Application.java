package com.airecruit.applicationservice.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "applications", uniqueConstraints = @UniqueConstraint(name = "uk_application_job_candidate", columnNames = {"job_id", "candidate_id"}))
public class Application {
    @Id private UUID id;
    @Column(name = "job_id", nullable = false) private UUID jobId;
    @Column(name = "candidate_id", nullable = false) private UUID candidateId;
    @Column(name = "recruiter_id", nullable = false) private UUID recruiterId;
    @Column(nullable = false) private String status = "PENDING";
    @Column(name = "cover_letter", columnDefinition = "TEXT") private String coverLetter;
    @Column(name = "cv_document_id") private UUID cvDocumentId;
    @Column(name = "ai_match_score") private Integer aiMatchScore;
    @Column(name = "ai_match_summary", columnDefinition = "TEXT") private String aiMatchSummary;
    @Column(name = "ai_match_status") private String aiMatchStatus = "PENDING";
    @Column(name = "applied_at", nullable = false) private Instant appliedAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    @PrePersist void prePersist() { if (id == null) id = UUID.randomUUID(); Instant now = Instant.now(); appliedAt = now; updatedAt = now; if (status == null) status = "PENDING"; if (aiMatchStatus == null) aiMatchStatus = "PENDING"; }
    @PreUpdate void preUpdate() { updatedAt = Instant.now(); }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getJobId() { return jobId; }
    public void setJobId(UUID jobId) { this.jobId = jobId; }
    public UUID getCandidateId() { return candidateId; }
    public void setCandidateId(UUID candidateId) { this.candidateId = candidateId; }
    public UUID getRecruiterId() { return recruiterId; }
    public void setRecruiterId(UUID recruiterId) { this.recruiterId = recruiterId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getCoverLetter() { return coverLetter; }
    public void setCoverLetter(String coverLetter) { this.coverLetter = coverLetter; }
    public UUID getCvDocumentId() { return cvDocumentId; }
    public void setCvDocumentId(UUID cvDocumentId) { this.cvDocumentId = cvDocumentId; }
    public Integer getAiMatchScore() { return aiMatchScore; }
    public void setAiMatchScore(Integer aiMatchScore) { this.aiMatchScore = aiMatchScore; }
    public String getAiMatchSummary() { return aiMatchSummary; }
    public void setAiMatchSummary(String aiMatchSummary) { this.aiMatchSummary = aiMatchSummary; }
    public String getAiMatchStatus() { return aiMatchStatus; }
    public void setAiMatchStatus(String aiMatchStatus) { this.aiMatchStatus = aiMatchStatus; }
    public Instant getAppliedAt() { return appliedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
