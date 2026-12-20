package com.airecruit.candidateservice.repo;

import com.airecruit.candidateservice.domain.Experience;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ExperienceRepository extends JpaRepository<Experience, UUID> {
    List<Experience> findByCandidateId(UUID candidateId);
    List<Experience> findByCandidateIdIn(List<UUID> candidateIds);
    void deleteByCandidateId(UUID candidateId);
}
