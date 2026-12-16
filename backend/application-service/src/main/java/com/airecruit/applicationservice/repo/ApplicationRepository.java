package com.airecruit.applicationservice.repo;

import com.airecruit.applicationservice.domain.Application;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ApplicationRepository extends JpaRepository<Application, UUID> {
    boolean existsByJobIdAndCandidateId(UUID jobId, UUID candidateId);
    Optional<Application> findByJobIdAndCandidateId(UUID jobId, UUID candidateId);
    Page<Application> findByCandidateId(UUID candidateId, Pageable pageable);
    Page<Application> findByRecruiterId(UUID recruiterId, Pageable pageable);
    List<Application> findByJobId(UUID jobId);
    Page<Application> findByJobId(UUID jobId, Pageable pageable);
}
