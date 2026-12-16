package com.airecruit.candidateservice.controller;

import com.airecruit.candidateservice.dto.CandidateDtos;
import com.airecruit.candidateservice.exception.ApiException;
import com.airecruit.candidateservice.security.RequestIdentityService;
import com.airecruit.candidateservice.service.CandidateService;
import com.airecruit.candidateservice.service.CvService;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CandidateControllerTest {
    @Mock CandidateService candidateService;
    @Mock CvService cvService;
    @Mock HttpServletRequest request;

    CandidateController controller;
    final UUID candidateId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        controller = new CandidateController(candidateService, cvService,
                new RequestIdentityService("test-secret-test-secret-test-secret-test-secret-123456"));
    }

    private void identity(UUID id, String role) {
        when(request.getHeader("X-User-Id")).thenReturn(id.toString());
        when(request.getHeader("X-User-Role")).thenReturn(role);
        when(request.getHeader("X-User-Email")).thenReturn("user@example.com");
    }

    private CandidateDtos.ProfileResponse profile() {
        return new CandidateDtos.ProfileResponse(candidateId, "Alice", "Backend Developer", "Summary",
                "0555123456", "Algiers", 3, "FULL_TIME", "REMOTE", "Algiers", null, null, null,
                70, List.of(), List.of(), List.of(), List.of(), List.of());
    }

    @Test
    void candidateCanReadOwnProfile() {
        identity(candidateId, "CANDIDATE");
        when(candidateService.getProfile(candidateId)).thenReturn(profile());
        assertEquals(candidateId, controller.myProfile(request).getBody().id());
    }

    @Test
    void candidateCannotReadAnotherProfile() {
        identity(UUID.randomUUID(), "CANDIDATE");
        ApiException ex = assertThrows(ApiException.class, () -> controller.profileById(request, candidateId));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
        verify(candidateService, never()).getProfile(any());
    }

    @Test
    void recruiterSeesProfessionalDataWithoutContactDetails() {
        identity(UUID.randomUUID(), "RECRUITER");
        when(candidateService.getProfile(candidateId)).thenReturn(profile());
        var body = controller.profileById(request, candidateId).getBody();
        assertNotNull(body);
        assertEquals("Alice", body.fullName());
        assertNull(body.phone());
        assertNull(body.location());
    }

    @Test
    void candidateCannotSearchProfiles() {
        identity(candidateId, "CANDIDATE");
        ApiException ex = assertThrows(ApiException.class, () -> controller.search(request, 0, 20));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }
}
