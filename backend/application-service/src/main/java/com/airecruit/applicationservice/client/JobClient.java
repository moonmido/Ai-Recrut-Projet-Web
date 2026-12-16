package com.airecruit.applicationservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.Map;
import java.util.UUID;

@FeignClient(name = "job-service", path = "/internal/jobs")
public interface JobClient {
    @GetMapping("/{id}/verification")
    Map<String, Object> verify(@RequestHeader("X-Internal-Api-Key") String key, @PathVariable("id") UUID id);
}
