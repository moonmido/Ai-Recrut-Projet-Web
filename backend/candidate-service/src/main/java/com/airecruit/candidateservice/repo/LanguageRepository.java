package com.airecruit.candidateservice.repo;

import com.airecruit.candidateservice.domain.Language;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface LanguageRepository extends JpaRepository<Language, UUID> {
    List<Language> findByCandidateId(UUID candidateId);
    List<Language> findByCandidateIdIn(List<UUID> candidateIds);
    void deleteByCandidateId(UUID candidateId);
}
