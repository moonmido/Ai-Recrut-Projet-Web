package com.airecruit.candidateservice.repo;

import com.airecruit.candidateservice.domain.Skill;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SkillRepository extends JpaRepository<Skill, UUID> {
    List<Skill> findByCandidateId(UUID candidateId);
    List<Skill> findByCandidateIdIn(List<UUID> candidateIds);
    void deleteByCandidateId(UUID candidateId);
}
