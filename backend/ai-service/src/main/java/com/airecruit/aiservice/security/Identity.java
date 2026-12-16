package com.airecruit.aiservice.security;
import java.util.UUID;
public record Identity(UUID userId, String role, String email) {}
