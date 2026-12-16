package com.airecruit.aiservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.Map;
import java.util.UUID;

@FeignClient(name = "job-service", path = "/internal/jobs")
public interface JobClient {
    @GetMapping("/{id}")
    Map<String, Object> job(@RequestHeader("X-Internal-Api-Key") String key, @PathVariable("id") UUID id);
}
