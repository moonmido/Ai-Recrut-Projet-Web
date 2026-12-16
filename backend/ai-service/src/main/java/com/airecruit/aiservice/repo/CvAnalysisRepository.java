package com.airecruit.aiservice.repo;

import com.airecruit.aiservice.domain.CvAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CvAnalysisRepository extends JpaRepository<CvAnalysis, UUID> {
    List<CvAnalysis> findByCandidateIdOrderByCreatedAtDesc(UUID candidateId);
}
