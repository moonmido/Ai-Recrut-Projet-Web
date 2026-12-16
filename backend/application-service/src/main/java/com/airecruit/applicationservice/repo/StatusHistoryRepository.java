package com.airecruit.applicationservice.repo;
import com.airecruit.applicationservice.domain.StatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;
public interface StatusHistoryRepository extends JpaRepository<StatusHistory, UUID> {
    List<StatusHistory> findByApplicationIdOrderByChangedAtDesc(UUID applicationId);
}
