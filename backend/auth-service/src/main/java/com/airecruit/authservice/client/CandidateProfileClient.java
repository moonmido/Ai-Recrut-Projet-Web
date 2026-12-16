package com.airecruit.authservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.Map;

@FeignClient(name = "candidate-service", path = "/internal/candidates")
public interface CandidateProfileClient {
    @PostMapping("/init")
    void initProfile(@RequestHeader("X-Internal-Api-Key") String internalKey, @RequestBody Map<String, Object> body);
}
