package com.airecruit.candidateservice.controller;

import com.airecruit.candidateservice.dto.CandidateDtos;
import com.airecruit.candidateservice.service.CandidateService;
import com.airecruit.candidateservice.service.CvService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/internal/candidates")
public class InternalCandidateController {
    private final CandidateService candidateService;
    private final CvService cvService;
    private final String apiKey;

    public InternalCandidateController(CandidateService candidateService, CvService cvService,
                                       @Value("${app.internal-api-key}") String apiKey) {
        this.candidateService = candidateService;
        this.cvService = cvService;
        this.apiKey = apiKey;
    }

    private void checkKey(String key) {
        if (key == null || !key.equals(apiKey)) {
            throw new com.airecruit.candidateservice.exception.ApiException(HttpStatus.UNAUTHORIZED, "Invalid internal API key");
        }
    }

    @PostMapping("/init")
    public ResponseEntity<Void> init(@RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
                                     @Valid @RequestBody CandidateDtos.InternalInitRequest body) {
        checkKey(key);
        candidateService.initProfile(body.userId(), body.email(), body.fullName());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/profile")
    public ResponseEntity<CandidateDtos.ProfileResponse> profile(@RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
                                                                 @PathVariable UUID id) {
        checkKey(key);
        return ResponseEntity.ok(candidateService.getProfile(id));
    }

    @GetMapping("/{id}/cv-text")
    public ResponseEntity<Map<String, String>> cvText(@RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
                                                      @PathVariable UUID id) {
        checkKey(key);
        var docs = cvService.list(id);
        if (docs.isEmpty()) return ResponseEntity.ok(Map.of("text", ""));
        return ResponseEntity.ok(Map.of("text", cvService.extractedText(cvService.getAny(docs.get(0).id())) == null ? "" : cvService.extractedText(cvService.getAny(docs.get(0).id()))));
    }

    @GetMapping("/cv/{documentId}/text")
    public ResponseEntity<Map<String, String>> cvTextById(@RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
                                                          @PathVariable UUID documentId) {
        checkKey(key);
        String text = cvService.extractedText(cvService.getAny(documentId));
        return ResponseEntity.ok(Map.of("text", text == null ? "" : text));
    }
}
