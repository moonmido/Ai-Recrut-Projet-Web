package com.airecruit.aiservice.controller;

import com.airecruit.aiservice.dto.AiDtos;
import com.airecruit.aiservice.exception.ApiException;
import com.airecruit.aiservice.service.AiService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/ai")
public class InternalAiController {
    private final AiService aiService;
    private final String apiKey;

    public InternalAiController(AiService aiService, @Value("${app.internal-api-key}") String apiKey) {
        this.aiService = aiService;
        this.apiKey = apiKey;
    }

    private void check(String key) {
        if (key == null || !key.equals(apiKey)) throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid internal API key");
    }

    @PostMapping("/match")
    public ResponseEntity<AiDtos.MatchResponse> match(@RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
                                                      @Valid @RequestBody AiDtos.MatchRequest body) {
        check(key);
        return ResponseEntity.ok(aiService.match(body.jobId(), body.candidateId()));
    }
}
