package com.airecruit.aiservice.controller;

import com.airecruit.aiservice.dto.AiDtos;
import com.airecruit.aiservice.exception.ApiException;
import com.airecruit.aiservice.security.Identity;
import com.airecruit.aiservice.security.RequestIdentityService;
import com.airecruit.aiservice.service.AiService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/ai")
public class AiController {
    private final AiService aiService;
    private final RequestIdentityService identityService;

    public AiController(AiService aiService, RequestIdentityService identityService) {
        this.aiService = aiService;
        this.identityService = identityService;
    }

    private Identity require(HttpServletRequest req) {
        Identity identity = identityService.resolve(req);
        if (identity.userId() == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        return identity;
    }

    @PostMapping("/cv/analyze")
    public ResponseEntity<AiDtos.CvAnalysisResponse> analyzeCv(HttpServletRequest req,
            @Valid @RequestBody AiDtos.AnalyzeFromCvRequest body,
            @RequestParam(value = "force", defaultValue = "false") boolean force) {
        Identity identity = require(req);
        if (!"CANDIDATE".equals(identity.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Candidate access required");
        }
        return ResponseEntity.ok(aiService.analyzeCv(identity.userId(), body.cvDocumentId(), force));
    }

    @GetMapping("/candidates/me/analysis/latest")
    public ResponseEntity<AiDtos.CvAnalysisResponse> latestAnalysis(HttpServletRequest req) {
        Identity identity = require(req);
        if (!"CANDIDATE".equals(identity.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Candidate access required");
        }
        return ResponseEntity.ok(aiService.latestAnalysis(identity.userId()));
    }

    @PostMapping("/match")
    public ResponseEntity<AiDtos.MatchResponse> match(HttpServletRequest req,
            @Valid @RequestBody AiDtos.MatchRequest body) {
        Identity identity = require(req);
        if (!"RECRUITER".equals(identity.role()) && !"ADMIN".equals(identity.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Recruiter access required");
        }
        return ResponseEntity.ok(aiService.match(body.jobId(), body.candidateId(), identity.userId(), identity.role()));
    }

    @GetMapping("/jobs/{jobId}/recommendations")
    public ResponseEntity<List<AiDtos.Recommendation>> recommendations(HttpServletRequest req, @PathVariable UUID jobId) {
        Identity identity = require(req);
        if (!"RECRUITER".equals(identity.role()) && !"ADMIN".equals(identity.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Recruiter access required");
        }
        return ResponseEntity.ok(aiService.recommendations(jobId, identity.userId(), identity.role()));
    }

    @PostMapping("/jobs/generate-description")
    public ResponseEntity<AiDtos.GenerateDescriptionResponse> generateDescription(HttpServletRequest req,
            @Valid @RequestBody AiDtos.GenerateDescriptionRequest body) {
        Identity identity = require(req);
        if (!"RECRUITER".equals(identity.role()) && !"ADMIN".equals(identity.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Recruiter access required");
        }
        return ResponseEntity.ok(aiService.generateDescription(body));
    }

    @PostMapping("/jobs/improve-description")
    public ResponseEntity<AiDtos.GenerateDescriptionResponse> improveDescription(HttpServletRequest req,
            @Valid @RequestBody AiDtos.ImproveDescriptionRequest body) {
        Identity identity = require(req);
        if (!"RECRUITER".equals(identity.role()) && !"ADMIN".equals(identity.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Recruiter access required");
        }
        return ResponseEntity.ok(aiService.improveDescription(body));
    }
}
