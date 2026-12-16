package com.airecruit.aiservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.Map;
import java.util.UUID;

@FeignClient(name = "candidate-service", path = "/internal/candidates")
public interface CandidateClient {
    @GetMapping("/{id}/profile")
    Map<String, Object> profile(@RequestHeader("X-Internal-Api-Key") String key, @PathVariable("id") UUID id);

    @GetMapping("/{id}/cv-text")
    Map<String, String> latestCvText(@RequestHeader("X-Internal-Api-Key") String key, @PathVariable("id") UUID id);

    @GetMapping("/cv/{documentId}/text")
    Map<String, String> cvTextById(@RequestHeader("X-Internal-Api-Key") String key, @PathVariable("documentId") UUID documentId);
}
