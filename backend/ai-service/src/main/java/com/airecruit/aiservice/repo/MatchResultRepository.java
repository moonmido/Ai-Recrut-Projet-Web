package com.airecruit.aiservice.repo;

import com.airecruit.aiservice.domain.MatchResult;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MatchResultRepository extends JpaRepository<MatchResult, UUID> {
    Optional<MatchResult> findFirstByJobIdAndCandidateIdOrderByCreatedAtDesc(UUID jobId, UUID candidateId);
    List<MatchResult> findByJobIdOrderByScoreDesc(UUID jobId);
}
