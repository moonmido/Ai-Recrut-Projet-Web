package com.airecruit.applicationservice.controller;

import com.airecruit.applicationservice.dto.ApplicationDtos;
import com.airecruit.applicationservice.exception.ApiException;
import com.airecruit.applicationservice.service.ApplicationService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/internal/applications")
public class InternalApplicationController {
    private final ApplicationService applicationService;
    private final String apiKey;

    public InternalApplicationController(ApplicationService applicationService, @Value("${app.internal-api-key}") String apiKey) {
        this.applicationService = applicationService;
        this.apiKey = apiKey;
    }

    private void check(String key) {
        if (key == null || !key.equals(apiKey)) throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid internal API key");
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApplicationDtos.ApplicationResponse> get(@RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
                                                                   @PathVariable UUID id) {
        check(key);
        return ResponseEntity.ok(applicationService.get(id, null, "ADMIN"));
    }
}
