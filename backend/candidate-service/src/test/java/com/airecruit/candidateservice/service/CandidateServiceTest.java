package com.airecruit.candidateservice.service;

import com.airecruit.candidateservice.domain.CandidateProfile;
import com.airecruit.candidateservice.domain.Skill;
import com.airecruit.candidateservice.dto.CandidateDtos;
import com.airecruit.candidateservice.repo.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CandidateServiceTest {
    @Mock CandidateRepository candidateRepository;
    @Mock EducationRepository educationRepository;
    @Mock ExperienceRepository experienceRepository;
    @Mock SkillRepository skillRepository;
    @Mock LanguageRepository languageRepository;
    @Mock CertificationRepository certificationRepository;

    private CandidateService service() {
        return new CandidateService(candidateRepository, educationRepository, experienceRepository, skillRepository, languageRepository, certificationRepository);
    }

    @Test
    void initProfileCreatesProfileOnce() {
        UUID id = UUID.randomUUID();
        when(candidateRepository.existsById(id)).thenReturn(false);
        service().initProfile(id, "a@b.com", "Alice");
        ArgumentCaptor<CandidateProfile> cap = ArgumentCaptor.forClass(CandidateProfile.class);
        verify(candidateRepository).save(cap.capture());
        assertEquals(id, cap.getValue().getId());
        assertEquals("Alice", cap.getValue().getFullName());
    }

    @Test
    void updateProfileRecomputesCompletion() {
        UUID id = UUID.randomUUID();
        CandidateProfile p = new CandidateProfile();
        p.setId(id);
        p.setFullName("Alice");
        when(candidateRepository.findById(id)).thenReturn(Optional.of(p));
        when(skillRepository.findByCandidateId(id)).thenReturn(List.of());
        when(experienceRepository.findByCandidateId(id)).thenReturn(List.of());
        when(educationRepository.findByCandidateId(id)).thenReturn(List.of());
        when(languageRepository.findByCandidateId(id)).thenReturn(List.of());

        CandidateDtos.ProfileResponse res = service().updateProfile(id, new CandidateDtos.ProfileUpdateRequest(null, "Backend Dev", "Summary", null, null, 3, null, null, null, null, null, null));
        assertEquals("Backend Dev", res.professionalTitle());
        assertTrue(res.profileCompletion() >= 35);
    }

    @Test
    void searchProfilesUsesBatchChildQueries() {
        UUID id = UUID.randomUUID();
        CandidateProfile p = new CandidateProfile();
        p.setId(id);
        p.setFullName("Alice");
        when(candidateRepository.findAll(any(Pageable.class))).thenReturn(new PageImpl<>(List.of(p)));

        var result = service().searchProfiles(PageRequest.of(0, 20));

        assertEquals(1, result.total());
        assertEquals("Alice", result.content().get(0).fullName());
        verify(educationRepository).findByCandidateIdIn(List.of(id));
        verify(experienceRepository).findByCandidateIdIn(List.of(id));
        verify(skillRepository).findByCandidateIdIn(List.of(id));
        verify(languageRepository).findByCandidateIdIn(List.of(id));
        verify(certificationRepository).findByCandidateIdIn(List.of(id));
        verify(skillRepository, never()).findByCandidateId(any());
    }

    @Test
    void deletingAnotherCandidatesSkillIsForbidden() {
        UUID owner = UUID.randomUUID();
        UUID other = UUID.randomUUID();
        Skill skill = new Skill();
        skill.setId(UUID.randomUUID());
        skill.setCandidateId(other);
        when(skillRepository.findById(skill.getId())).thenReturn(Optional.of(skill));
        assertThrows(com.airecruit.candidateservice.exception.ApiException.class,
                () -> service().deleteSkill(owner, skill.getId()));
    }
}
