package com.airecruit.candidateservice.domain;

import jakarta.persistence.*;
import java.util.UUID;

@MappedSuperclass
public abstract class ProfileItem {
    @Id
    private UUID id;
    @Column(name = "candidate_id", nullable = false) private UUID candidateId;

    @PrePersist void prePersist() { if (id == null) id = UUID.randomUUID(); }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getCandidateId() { return candidateId; }
    public void setCandidateId(UUID candidateId) { this.candidateId = candidateId; }
}
