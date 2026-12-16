package com.airecruit.applicationservice.service;

import com.airecruit.applicationservice.client.AiClient;
import com.airecruit.applicationservice.client.JobClient;
import com.airecruit.applicationservice.domain.Application;
import com.airecruit.applicationservice.dto.ApplicationDtos;
import com.airecruit.applicationservice.exception.ApiException;
import com.airecruit.applicationservice.repo.ApplicationRepository;
import com.airecruit.applicationservice.repo.StatusHistoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ApplicationServiceTest {
    @Mock ApplicationRepository applicationRepository;
    @Mock StatusHistoryRepository historyRepository;
    @Mock JobClient jobClient;
    @Mock AiClient aiClient;

    ApplicationService service;
    StatusTransitionValidator validator = new StatusTransitionValidator();

    @BeforeEach
    void setUp() {
        service = new ApplicationService(applicationRepository, historyRepository, jobClient, aiClient, validator, "key");
    }

    private Map<String, Object> openJob(UUID recruiterId) {
        return Map.of("exists", true, "published", true, "open", true, "deadline", Instant.now().plusSeconds(3600).toString(),
                "recruiterId", recruiterId.toString(), "title", "Java Dev");
    }

    @Test
    void duplicateApplicationRejected() {
        UUID jobId = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        when(applicationRepository.existsByJobIdAndCandidateId(jobId, candidateId)).thenReturn(true);
        ApiException ex = assertThrows(ApiException.class, () -> service.apply(candidateId, "CANDIDATE",
                new ApplicationDtos.ApplyRequest(jobId, null, null)));
        assertEquals(409, ex.getStatus().value());
    }

    @Test
    void applyToUnpublishedJobRejected() {
        UUID jobId = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        when(applicationRepository.existsByJobIdAndCandidateId(jobId, candidateId)).thenReturn(false);
        when(jobClient.verify(anyString(), eq(jobId))).thenReturn(Map.of("exists", true, "published", false, "open", false,
                "deadline", "", "recruiterId", UUID.randomUUID().toString(), "title", "Job"));
        ApiException ex = assertThrows(ApiException.class, () -> service.apply(candidateId, "CANDIDATE",
                new ApplicationDtos.ApplyRequest(jobId, null, null)));
        assertEquals(400, ex.getStatus().value());
    }

    @Test
    void successfulApplicationStoresAiScore() {
        UUID jobId = UUID.randomUUID();
        UUID candidateId = UUID.randomUUID();
        UUID recruiterId = UUID.randomUUID();
        when(applicationRepository.existsByJobIdAndCandidateId(jobId, candidateId)).thenReturn(false);
        when(jobClient.verify(anyString(), eq(jobId))).thenReturn(openJob(recruiterId));
        when(applicationRepository.save(any(Application.class))).thenAnswer(inv -> inv.getArgument(0));
        when(aiClient.match(anyString(), any())).thenReturn(new ApplicationDtos.MatchResponse(87, "Strong match"));

        var res = service.apply(candidateId, "CANDIDATE", new ApplicationDtos.ApplyRequest(jobId, "Dear recruiter", null));
        assertEquals("PENDING", res.status());
        assertEquals(87, res.aiMatchScore());
        assertEquals("COMPLETED", res.aiMatchStatus());
        verify(historyRepository).save(any());
    }

    @Test
    void invalidStatusTransitionRejected() {
        Application app = new Application();
        app.setId(UUID.randomUUID());
        app.setJobId(UUID.randomUUID());
        app.setRecruiterId(UUID.randomUUID());
        app.setCandidateId(UUID.randomUUID());
        app.setStatus("REJECTED");
        when(applicationRepository.findById(app.getId())).thenReturn(java.util.Optional.of(app));
        ApiException ex = assertThrows(ApiException.class, () -> service.updateStatus(app.getId(), app.getRecruiterId(), "RECRUITER",
                new ApplicationDtos.StatusRequest("ACCEPTED", null)));
        assertEquals(422, ex.getStatus().value());
    }

    @Test
    void recruiterCannotAccessAnotherRecruitersApplication() {
        Application app = new Application();
        app.setId(UUID.randomUUID());
        app.setJobId(UUID.randomUUID());
        app.setRecruiterId(UUID.randomUUID());
        app.setCandidateId(UUID.randomUUID());
        app.setStatus("PENDING");
        when(applicationRepository.findById(app.getId())).thenReturn(java.util.Optional.of(app));
        assertThrows(ApiException.class, () -> service.get(app.getId(), UUID.randomUUID(), "RECRUITER"));
    }
}
