package com.airecruit.jobservice.repo;

import com.airecruit.jobservice.domain.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.UUID;

public interface JobRepository extends JpaRepository<Job, UUID>, JpaSpecificationExecutor<Job> {
    Page<Job> findByStatus(String status, Pageable pageable);
    Page<Job> findByRecruiterId(UUID recruiterId, Pageable pageable);
}
