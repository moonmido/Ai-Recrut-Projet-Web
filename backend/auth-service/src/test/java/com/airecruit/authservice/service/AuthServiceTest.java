package com.airecruit.authservice.service;

import com.airecruit.authservice.client.CandidateProfileClient;
import com.airecruit.authservice.domain.Role;
import com.airecruit.authservice.domain.User;
import com.airecruit.authservice.dto.AuthDtos;
import com.airecruit.authservice.exception.ApiException;
import com.airecruit.authservice.repo.RefreshTokenRepository;
import com.airecruit.authservice.repo.UserRepository;
import com.airecruit.authservice.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock UserRepository userRepository;
    @Mock RefreshTokenRepository refreshTokenRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock CandidateProfileClient candidateProfileClient;
    JwtService jwtService;
    AuthService authService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService("test-secret-test-secret-test-secret-test-secret-123456", 900000, 604800000);
        authService = new AuthService(userRepository, refreshTokenRepository, passwordEncoder, jwtService, candidateProfileClient, "internal-key");
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmailIgnoreCase("a@b.com")).thenReturn(true);
        ApiException ex = assertThrows(ApiException.class,
                () -> authService.register(new AuthDtos.RegisterRequest("a@b.com", "password123", Role.CANDIDATE, "A")));
        assertEquals(409, ex.getStatus().value());
    }

    @Test
    void loginRejectsInvalidPassword() {
        User u = new User();
        u.setEmail("a@b.com");
        u.setPasswordHash("hash");
        u.setRole(Role.CANDIDATE);
        u.setEnabled(true);
        when(userRepository.findByEmailIgnoreCase("a@b.com")).thenReturn(Optional.of(u));
        when(passwordEncoder.matches("bad", "hash")).thenReturn(false);
        ApiException ex = assertThrows(ApiException.class,
                () -> authService.login(new AuthDtos.LoginRequest("a@b.com", "bad")));
        assertEquals(401, ex.getStatus().value());
    }

    @Test
    void registerCandidateCallsProfileInit() {
        when(userRepository.existsByEmailIgnoreCase("a@b.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hash");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            if (u.getId() == null) u.setId(java.util.UUID.randomUUID());
            return u;
        });
        when(refreshTokenRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AuthDtos.AuthResponse res = authService.register(new AuthDtos.RegisterRequest("a@b.com", "password123", Role.CANDIDATE, "A"));

        assertNotNull(res.accessToken());
        verify(candidateProfileClient).initProfile(eq("internal-key"), anyMap());
    }
}
