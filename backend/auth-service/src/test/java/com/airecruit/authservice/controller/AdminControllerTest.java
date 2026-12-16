package com.airecruit.authservice.controller;

import com.airecruit.authservice.domain.Role;
import com.airecruit.authservice.dto.AuthDtos;
import com.airecruit.authservice.exception.ApiException;
import com.airecruit.authservice.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminControllerTest {
    @Mock AuthService authService;
    AdminController controller;

    @BeforeEach
    void setUp() { controller = new AdminController(authService); }

    @Test
    void adminCanListUsers() {
        UUID id = UUID.randomUUID();
        when(authService.listUsers()).thenReturn(List.of(
                new AuthDtos.UserResponse(id, "user@example.com", Role.CANDIDATE, true, Instant.now())));
        assertEquals(1, controller.list("ADMIN").getBody().size());
    }

    @Test
    void nonAdminIsRejected() {
        ApiException ex = assertThrows(ApiException.class, () -> controller.list("RECRUITER"));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
        verify(authService, never()).listUsers();
    }

    @Test
    void adminCanDisableUser() {
        UUID id = UUID.randomUUID();
        when(authService.setEnabled(id, false)).thenReturn(
                new AuthDtos.UserResponse(id, "user@example.com", Role.CANDIDATE, false, Instant.now()));
        assertFalse(controller.setEnabled("ADMIN", id, false).getBody().enabled());
    }
}
