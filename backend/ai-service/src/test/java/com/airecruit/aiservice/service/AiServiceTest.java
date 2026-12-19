package com.airecruit.aiservice.service;

import com.airecruit.aiservice.client.CandidateClient;
import com.airecruit.aiservice.client.JobClient;
import com.airecruit.aiservice.domain.CvAnalysis;
import com.airecruit.aiservice.exception.ApiException;
import com.airecruit.aiservice.repo.CvAnalysisRepository;
import com.airecruit.aiservice.repo.MatchResultRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AiServiceTest {
    @Mock GroqClient groqClient;
    @Mock CandidateClient candidateClient;
    @Mock JobClient jobClient;
    @Mock CvAnalysisRepository cvAnalysisRepository;
    @Mock MatchResultRepository matchResultRepository;

    AiService service;
    UUID candidateId = UUID.randomUUID();
    UUID jobId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        service = new AiService(groqClient, new PromptTemplates(), candidateClient, jobClient,
                cvAnalysisRepository, matchResultRepository, new ObjectMapper(), "key", "test-model");
    }

    @Test
    void cvAnalysisSucceedsWithValidGroqJson() {
        when(candidateClient.cvTextById(anyString(), any())).thenReturn(Map.of("text", "John Doe. Java developer with 5 years."));
        when(groqClient.complete(anyString())).thenReturn("""
                {"fullName":"John Doe","professionalTitle":"Backend Developer","summary":"Experienced backend developer",
                 "skills":["Java","Spring Boot"],
                 "experience":[{"company":"TechCorp","position":"Developer","period":"2022-2024","description":"Spring Boot"}],
                 "education":[{"school":"USTHB","degree":"Engineer","field":"Computer Science","period":"2018-2023"}],
                 "languages":[],
                 "certifications":[],"suggestions":[]}
                """);
        var result = service.analyzeCv(candidateId, UUID.randomUUID());
        assertEquals("John Doe", result.fullName());
        assertTrue(result.skills().contains("Java"));
        assertEquals("TechCorp", result.experience().get(0).company());
        assertEquals("USTHB", result.education().get(0).school());
        verify(cvAnalysisRepository).save(any());
    }

    @Test
    void completedAnalysisIsReusedWithoutCallingGroq() {
        UUID documentId = UUID.randomUUID();
        CvAnalysis cached = new CvAnalysis();
        cached.setCandidateId(candidateId);
        cached.setCvDocumentId(documentId);
        cached.setStatus("COMPLETED");
        cached.setModel("test-model");
        cached.setPromptVersion(PromptTemplates.CV_VERSION);
        cached.setResultJson("""
                {"fullName":"Cached User","skills":["Java"],"experience":[],"education":[],
                 "languages":[],"certifications":[],"suggestions":[]}
                """);
        when(cvAnalysisRepository.findByCandidateIdOrderByCreatedAtDesc(candidateId)).thenReturn(List.of(cached));

        var result = service.analyzeCv(candidateId, documentId);

        assertEquals("Cached User", result.fullName());
        verifyNoInteractions(groqClient, candidateClient);
    }

    @Test
    void invalidAiJsonIsRejected() {
        when(candidateClient.latestCvText(anyString(), any())).thenReturn(Map.of("text", "Some valid CV text here for analysis."));
        when(groqClient.complete(anyString())).thenReturn("not json");
        ApiException ex = assertThrows(ApiException.class, () -> service.analyzeCv(candidateId, null));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        verify(cvAnalysisRepository).save(any());
    }

    @Test
    void groqUnavailableDoesNotPretendSuccess() {
        when(candidateClient.latestCvText(anyString(), any())).thenReturn(Map.of("text", "Valid CV text for analysis purposes."));
        when(groqClient.complete(anyString())).thenThrow(new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Groq unavailable"));
        ApiException ex = assertThrows(ApiException.class, () -> service.analyzeCv(candidateId, null));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
        verify(cvAnalysisRepository, atLeastOnce()).save(any());
    }

    @Test
    void cvExtractionFailureHandledGracefully() {
        when(candidateClient.latestCvText(anyString(), any())).thenReturn(Map.of("text", ""));
        ApiException ex = assertThrows(ApiException.class, () -> service.analyzeCv(candidateId, null));
        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, ex.getStatus());
    }

    @Test
    void matchingScoreIsValidated() {
        when(jobClient.job(anyString(), any())).thenReturn(Map.of("id", jobId.toString(), "title", "Java Dev"));
        when(candidateClient.profile(anyString(), any())).thenReturn(Map.of("id", candidateId.toString(), "fullName", "John"));
        when(candidateClient.latestCvText(anyString(), any())).thenReturn(Map.of("text", "Java"));
        when(groqClient.complete(anyString())).thenReturn("{\"score\":150,\"explanation\":\"bad\"}");
        ApiException ex = assertThrows(ApiException.class, () -> service.match(jobId, candidateId));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
        verify(matchResultRepository, never()).save(any());
    }

    @Test
    void successfulMatchIsPersisted() {
        when(jobClient.job(anyString(), any())).thenReturn(Map.of("id", jobId.toString(), "title", "Java Dev"));
        when(candidateClient.profile(anyString(), any())).thenReturn(Map.of("id", candidateId.toString(), "fullName", "John"));
        when(candidateClient.latestCvText(anyString(), any())).thenReturn(Map.of("text", "Java"));
        when(groqClient.complete(anyString())).thenReturn("""
                {"score":87,"matchedSkills":["Java"],"missingSkills":["Kubernetes"],
                 "strengths":["Strong backend experience"],"gaps":["No Kubernetes"],"explanation":"Good fit"}
                """);
        var result = service.match(jobId, candidateId);
        assertEquals(87, result.score());
        verify(matchResultRepository).save(any());
    }

    @Test
    void recruiterCannotMatchAnotherRecruitersJob() {
        when(jobClient.job(anyString(), any())).thenReturn(Map.of(
                "id", jobId.toString(), "title", "Java Dev", "recruiterId", UUID.randomUUID().toString()));
        ApiException ex = assertThrows(ApiException.class,
                () -> service.match(jobId, candidateId, UUID.randomUUID(), "RECRUITER"));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
        verify(groqClient, never()).complete(anyString());
    }

    @Test
    void latestCvCanBeAnalyzedWithoutDocumentId() {
        when(candidateClient.latestCvText(anyString(), any())).thenReturn(Map.of("text", "Java developer with Spring Boot experience."));
        when(groqClient.complete(anyString())).thenReturn("""
                {"fullName":"John Doe","skills":["Java"],"experience":[],"education":[],
                 "languages":[],"certifications":[],"suggestions":[]}
                """);
        var result = service.analyzeCv(candidateId, null);
        assertEquals("John Doe", result.fullName());
        verify(candidateClient).latestCvText(anyString(), eq(candidateId));
    }
}
