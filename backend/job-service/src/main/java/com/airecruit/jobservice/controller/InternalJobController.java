package com.airecruit.jobservice.controller;

import com.airecruit.jobservice.domain.Job;
import com.airecruit.jobservice.dto.JobDtos;
import com.airecruit.jobservice.exception.ApiException;
import com.airecruit.jobservice.service.JobService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/internal/jobs")
public class InternalJobController {
    private final JobService jobService;
    private final String apiKey;

    public InternalJobController(JobService jobService, @Value("${app.internal-api-key}") String apiKey) {
        this.jobService = jobService;
        this.apiKey = apiKey;
    }

    private void check(String key) {
        if (key == null || !key.equals(apiKey)) throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid internal API key");
    }

    @GetMapping("/{id}")
    public ResponseEntity<JobDtos.JobResponse> get(@RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
                                                   @PathVariable UUID id) {
        check(key);
        return ResponseEntity.ok(jobService.get(id));
    }

    @GetMapping("/{id}/entity")
    public ResponseEntity<Job> entity(@RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
                                      @PathVariable UUID id) {
        check(key);
        return ResponseEntity.ok(jobService.requireJobEntity(id));
    }

    @GetMapping("/{id}/verification")
    public ResponseEntity<java.util.Map<String, Object>> verification(
            @RequestHeader(value = "X-Internal-Api-Key", required = false) String key,
            @PathVariable UUID id) {
        check(key);
        Job job = jobService.requireJobEntity(id);
        boolean open = "PUBLISHED".equals(job.getStatus())
                && (job.getApplicationDeadline() == null || job.getApplicationDeadline().isAfter(java.time.Instant.now()));
        java.util.Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("exists", true);
        body.put("published", "PUBLISHED".equals(job.getStatus()));
        body.put("open", open);
        body.put("deadline", job.getApplicationDeadline() == null ? null : job.getApplicationDeadline().toString());
        body.put("recruiterId", job.getRecruiterId().toString());
        body.put("title", job.getTitle());
        return ResponseEntity.ok(body);
    }
}
