package com.airecruit.applicationservice.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "application_status_history")
public class StatusHistory {
    @Id private UUID id;
    @Column(name = "application_id", nullable = false) private UUID applicationId;
    @Column(name = "old_status") private String oldStatus;
    @Column(name = "new_status", nullable = false) private String newStatus;
    @Column(name = "changed_by") private UUID changedBy;
    private String note;
    @Column(name = "changed_at", nullable = false) private Instant changedAt;

    @PrePersist void prePersist() { if (id == null) id = UUID.randomUUID(); changedAt = Instant.now(); }
    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public void setApplicationId(UUID applicationId) { this.applicationId = applicationId; }
    public String getOldStatus() { return oldStatus; }
    public void setOldStatus(String oldStatus) { this.oldStatus = oldStatus; }
    public String getNewStatus() { return newStatus; }
    public void setNewStatus(String newStatus) { this.newStatus = newStatus; }
    public UUID getChangedBy() { return changedBy; }
    public void setChangedBy(UUID changedBy) { this.changedBy = changedBy; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Instant getChangedAt() { return changedAt; }
}
