package com.airecruit.candidateservice.repo;

import com.airecruit.candidateservice.domain.Certification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CertificationRepository extends JpaRepository<Certification, UUID> {
    List<Certification> findByCandidateId(UUID candidateId);
    List<Certification> findByCandidateIdIn(List<UUID> candidateIds);
    void deleteByCandidateId(UUID candidateId);
}
