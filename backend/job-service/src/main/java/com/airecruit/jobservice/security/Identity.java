package com.airecruit.jobservice.security;
import java.util.UUID;
public record Identity(UUID userId, String role, String email) {}
