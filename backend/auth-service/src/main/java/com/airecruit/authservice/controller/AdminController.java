package com.airecruit.authservice.controller;

import com.airecruit.authservice.dto.AuthDtos;
import com.airecruit.authservice.exception.ApiException;
import com.airecruit.authservice.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/users")
public class AdminController {
    private final AuthService authService;

    public AdminController(AuthService authService) {
        this.authService = authService;
    }

    private void requireAdmin(String role) {
        if (!"ADMIN".equals(role)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Admin access required");
        }
    }

    @GetMapping
    public ResponseEntity<List<AuthDtos.UserResponse>> list(
            @RequestHeader(value = "X-User-Role", required = false) String role) {
        requireAdmin(role);
        return ResponseEntity.ok(authService.listUsers());
    }

    @PatchMapping("/{id}/enabled")
    public ResponseEntity<AuthDtos.UserResponse> setEnabled(
            @RequestHeader(value = "X-User-Role", required = false) String role,
            @PathVariable UUID id,
            @RequestParam boolean enabled) {
        requireAdmin(role);
        return ResponseEntity.ok(authService.setEnabled(id, enabled));
    }
}
