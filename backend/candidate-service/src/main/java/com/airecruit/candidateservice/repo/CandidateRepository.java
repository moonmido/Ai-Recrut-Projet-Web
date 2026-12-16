package com.airecruit.candidateservice.repo;

import com.airecruit.candidateservice.domain.CandidateProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface CandidateRepository extends JpaRepository<CandidateProfile, UUID> {}
