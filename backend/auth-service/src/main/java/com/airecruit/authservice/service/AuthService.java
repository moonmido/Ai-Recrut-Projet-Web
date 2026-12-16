package com.airecruit.authservice.service;

import com.airecruit.authservice.client.CandidateProfileClient;
import com.airecruit.authservice.domain.RefreshToken;
import com.airecruit.authservice.domain.Role;
import com.airecruit.authservice.domain.User;
import com.airecruit.authservice.dto.AuthDtos;
import com.airecruit.authservice.exception.ApiException;
import com.airecruit.authservice.repo.RefreshTokenRepository;
import com.airecruit.authservice.repo.UserRepository;
import com.airecruit.authservice.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CandidateProfileClient candidateProfileClient;
    private final String internalApiKey;

    public AuthService(UserRepository userRepository, RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder, JwtService jwtService,
                       CandidateProfileClient candidateProfileClient,
                       @Value("${app.internal-api-key}") String internalApiKey) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.candidateProfileClient = candidateProfileClient;
        this.internalApiKey = internalApiKey;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        if (req.role() == Role.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Admin registration is not allowed");
        }
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(req.role());
        user.setEnabled(true);
        user = userRepository.save(user);

        if (req.role() == Role.CANDIDATE) {
            try {
                candidateProfileClient.initProfile(internalApiKey, Map.of(
                        "userId", user.getId().toString(),
                        "email", user.getEmail(),
                        "fullName", req.fullName() == null ? "" : req.fullName().trim()
                ));
            } catch (Exception e) {
                // Transaction will roll back user creation to avoid inconsistent accounts.
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Candidate profile initialization failed. Please retry.");
            }
        }
        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        if (!user.isEnabled() || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(AuthDtos.RefreshRequest req) {
        Claims claims;
        try {
            claims = jwtService.parse(req.refreshToken());
        } catch (JwtException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid or expired refresh token");
        }
        if (!"refresh".equals(String.valueOf(claims.get("type")))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid refresh token");
        }
        String hash = TokenHash.sha256(req.refreshToken());
        RefreshToken stored = refreshTokenRepository.findByTokenHashAndRevokedAtIsNull(hash)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token revoked or not found"));
        if (stored.getExpiresAt().isBefore(Instant.now())) {
            stored.setRevokedAt(Instant.now());
            refreshTokenRepository.save(stored);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token expired");
        }
        User user = stored.getUser();
        if (!user.isEnabled()) throw new ApiException(HttpStatus.UNAUTHORIZED, "Account disabled");
        stored.setRevokedAt(Instant.now());
        refreshTokenRepository.save(stored);
        return issueTokens(user);
    }

    @Transactional
    public void logout(AuthDtos.RefreshRequest req) {
        String hash = TokenHash.sha256(req.refreshToken());
        refreshTokenRepository.findByTokenHashAndRevokedAtIsNull(hash).ifPresent(rt -> {
            rt.setRevokedAt(Instant.now());
            refreshTokenRepository.save(rt);
        });
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserResponse me(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public List<AuthDtos.UserResponse> listUsers() {
        return userRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional
    public AuthDtos.UserResponse setEnabled(UUID userId, boolean enabled) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        user.setEnabled(enabled);
        return toResponse(userRepository.save(user));
    }

    private AuthDtos.AuthResponse issueTokens(User user) {
        String access = jwtService.generateAccessToken(user);
        String refresh = jwtService.generateRefreshToken(user);
        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(TokenHash.sha256(refresh));
        rt.setExpiresAt(jwtService.refreshExpiryInstant());
        refreshTokenRepository.save(rt);
        return new AuthDtos.AuthResponse(access, refresh, "Bearer", jwtService.getAccessExpirationMs(), toResponse(user));
    }

    private AuthDtos.UserResponse toResponse(User user) {
        return new AuthDtos.UserResponse(user.getId(), user.getEmail(), user.getRole(), user.isEnabled(), user.getCreatedAt());
    }
}
