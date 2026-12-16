package com.airecruit.applicationservice.security;
import java.util.UUID;
public record Identity(UUID userId, String role, String email) {}
