package com.airecruit.candidateservice.repo;

import com.airecruit.candidateservice.domain.Education;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface EducationRepository extends JpaRepository<Education, UUID> {
    List<Education> findByCandidateId(UUID candidateId);
    void deleteByCandidateId(UUID candidateId);
}
