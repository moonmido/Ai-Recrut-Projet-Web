package com.airecruit.jobservice.controller;

import com.airecruit.jobservice.dto.JobDtos;
import com.airecruit.jobservice.exception.ApiException;
import com.airecruit.jobservice.security.Identity;
import com.airecruit.jobservice.security.RequestIdentityService;
import com.airecruit.jobservice.service.JobService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/jobs")
public class JobController {
    private final JobService jobService;
    private final RequestIdentityService identityService;

    public JobController(JobService jobService, RequestIdentityService identityService) {
        this.jobService = jobService;
        this.identityService = identityService;
    }

    private Identity requireIdentity(HttpServletRequest req) {
        Identity id = identityService.resolve(req);
        if (id.userId() == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        return id;
    }

    @GetMapping
    public ResponseEntity<Page<JobDtos.JobResponse>> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String workMode,
            @RequestParam(required = false) String employmentType,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String skill,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        var result = jobService.search(q, location, workMode, employmentType, status, skill, pageable);
        return ResponseEntity.ok(new PageImpl<>(result.content(), pageable, result.total()));
    }

    @GetMapping("/mine")
    public ResponseEntity<Page<JobDtos.JobResponse>> mine(HttpServletRequest req,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Identity id = requireIdentity(req);
        if (!"RECRUITER".equals(id.role()) && !"ADMIN".equals(id.role())) throw new ApiException(HttpStatus.FORBIDDEN, "Access denied");
        return ResponseEntity.ok(jobService.mine(id.userId(), PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<JobDtos.JobResponse> get(@PathVariable UUID id) {
        return ResponseEntity.ok(jobService.get(id));
    }

    @PostMapping
    public ResponseEntity<JobDtos.JobResponse> create(HttpServletRequest req, @Valid @RequestBody JobDtos.JobRequest body) {
        Identity id = requireIdentity(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(jobService.create(id.userId(), id.role(), body));
    }

    @PutMapping("/{id}")
    public ResponseEntity<JobDtos.JobResponse> update(HttpServletRequest req, @PathVariable UUID id, @Valid @RequestBody JobDtos.JobRequest body) {
        Identity identity = requireIdentity(req);
        return ResponseEntity.ok(jobService.update(id, identity.userId(), identity.role(), body));
    }

    @PatchMapping("/{id}/publish")
    public ResponseEntity<JobDtos.JobResponse> publish(HttpServletRequest req, @PathVariable UUID id) {
        Identity identity = requireIdentity(req);
        return ResponseEntity.ok(jobService.publish(id, identity.userId(), identity.role()));
    }

    @PatchMapping("/{id}/close")
    public ResponseEntity<JobDtos.JobResponse> close(HttpServletRequest req, @PathVariable UUID id) {
        Identity identity = requireIdentity(req);
        return ResponseEntity.ok(jobService.close(id, identity.userId(), identity.role()));
    }

    @PatchMapping("/{id}/moderate")
    public ResponseEntity<JobDtos.JobResponse> moderate(HttpServletRequest req, @PathVariable UUID id, @RequestBody java.util.Map<String, String> body) {
        Identity identity = requireIdentity(req);
        if (!"ADMIN".equals(identity.role())) throw new ApiException(HttpStatus.FORBIDDEN, "Admin only");
        return ResponseEntity.ok(jobService.moderate(id, body.get("action")));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(HttpServletRequest req, @PathVariable UUID id) {
        Identity identity = requireIdentity(req);
        jobService.delete(id, identity.userId(), identity.role());
        return ResponseEntity.noContent().build();
    }
}
