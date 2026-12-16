package com.airecruit.aiservice.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "cv_analyses")
public class CvAnalysis {
    @Id private UUID id;
    @Column(name = "candidate_id", nullable = false) private UUID candidateId;
    @Column(name = "cv_document_id") private UUID cvDocumentId;
    @Column(nullable = false) private String status;
    @Column(name = "result_json", columnDefinition = "TEXT") private String resultJson;
    @Column(name = "error_message", columnDefinition = "TEXT") private String errorMessage;
    private String model;
    @Column(name = "prompt_version") private String promptVersion;
    @Column(name = "created_at", nullable = false) private Instant createdAt;

    @PrePersist void prePersist() { if (id == null) id = UUID.randomUUID(); createdAt = Instant.now(); }
    public UUID getId() { return id; }
    public UUID getCandidateId() { return candidateId; }
    public void setCandidateId(UUID candidateId) { this.candidateId = candidateId; }
    public UUID getCvDocumentId() { return cvDocumentId; }
    public void setCvDocumentId(UUID cvDocumentId) { this.cvDocumentId = cvDocumentId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getResultJson() { return resultJson; }
    public void setResultJson(String resultJson) { this.resultJson = resultJson; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public String getPromptVersion() { return promptVersion; }
    public void setPromptVersion(String promptVersion) { this.promptVersion = promptVersion; }
    public Instant getCreatedAt() { return createdAt; }
}
