package com.airecruit.applicationservice.controller;

import com.airecruit.applicationservice.dto.ApplicationDtos;
import com.airecruit.applicationservice.exception.ApiException;
import com.airecruit.applicationservice.security.Identity;
import com.airecruit.applicationservice.security.RequestIdentityService;
import com.airecruit.applicationservice.service.ApplicationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/applications")
public class ApplicationController {
    private final ApplicationService applicationService;
    private final RequestIdentityService identityService;

    public ApplicationController(ApplicationService applicationService, RequestIdentityService identityService) {
        this.applicationService = applicationService;
        this.identityService = identityService;
    }

    private Identity requireIdentity(HttpServletRequest req) {
        Identity id = identityService.resolve(req);
        if (id.userId() == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        return id;
    }

    @PostMapping
    public ResponseEntity<ApplicationDtos.ApplicationResponse> apply(HttpServletRequest req,
            @Valid @RequestBody ApplicationDtos.ApplyRequest body) {
        Identity id = requireIdentity(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(applicationService.apply(id.userId(), id.role(), body));
    }

    @GetMapping("/me")
    public ResponseEntity<Page<ApplicationDtos.ApplicationResponse>> myApplications(HttpServletRequest req,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Identity id = requireIdentity(req);
        return ResponseEntity.ok(applicationService.myApplications(id.userId(), PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "appliedAt"))));
    }

    @GetMapping("/recruiter")
    public ResponseEntity<Page<ApplicationDtos.ApplicationResponse>> recruiterApplications(HttpServletRequest req,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        Identity id = requireIdentity(req);
        if (!"RECRUITER".equals(id.role()) && !"ADMIN".equals(id.role())) throw new ApiException(HttpStatus.FORBIDDEN, "Access denied");
        return ResponseEntity.ok(applicationService.recruiterApplications(id.userId(), PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "appliedAt"))));
    }

    @GetMapping("/job/{jobId}")
    public ResponseEntity<List<ApplicationDtos.ApplicationResponse>> forJob(HttpServletRequest req, @PathVariable UUID jobId) {
        Identity id = requireIdentity(req);
        return ResponseEntity.ok(applicationService.forJob(jobId, id.userId(), id.role()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApplicationDtos.ApplicationResponse> get(HttpServletRequest req, @PathVariable UUID id) {
        Identity identity = requireIdentity(req);
        return ResponseEntity.ok(applicationService.get(id, identity.userId(), identity.role()));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApplicationDtos.ApplicationResponse> updateStatus(HttpServletRequest req, @PathVariable UUID id,
            @Valid @RequestBody ApplicationDtos.StatusRequest body) {
        Identity identity = requireIdentity(req);
        return ResponseEntity.ok(applicationService.updateStatus(id, identity.userId(), identity.role(), body));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<List<ApplicationDtos.StatusHistoryResponse>> history(HttpServletRequest req, @PathVariable UUID id) {
        Identity identity = requireIdentity(req);
        return ResponseEntity.ok(applicationService.history(id, identity.userId(), identity.role()));
    }
}
