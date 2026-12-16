package com.airecruit.authservice.dto;

import com.airecruit.authservice.domain.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public class AuthDtos {
    public record RegisterRequest(@Email @NotBlank String email,
                                  @NotBlank @Size(min = 8, max = 100) String password,
                                  @NotNull Role role,
                                  String fullName) {}
    public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {}
    public record RefreshRequest(@NotBlank String refreshToken) {}
    public record AuthResponse(String accessToken, String refreshToken, String tokenType, long expiresInMs, UserResponse user) {}
    public record UserResponse(UUID id, String email, Role role, boolean enabled, Instant createdAt) {}
    public record MessageResponse(String message) {}
}
