package com.airecruit.candidateservice.controller;

import com.airecruit.candidateservice.domain.CvDocument;
import com.airecruit.candidateservice.dto.CandidateDtos;
import com.airecruit.candidateservice.exception.ApiException;
import com.airecruit.candidateservice.security.Identity;
import com.airecruit.candidateservice.security.RequestIdentityService;
import com.airecruit.candidateservice.service.CandidateService;
import com.airecruit.candidateservice.service.CvService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/candidates")
public class CandidateController {
    private final CandidateService candidateService;
    private final CvService cvService;
    private final RequestIdentityService identityService;

    public CandidateController(CandidateService candidateService, CvService cvService,
                               RequestIdentityService identityService) {
        this.candidateService = candidateService;
        this.cvService = cvService;
        this.identityService = identityService;
    }

    private Identity require(HttpServletRequest req) {
        Identity identity;
        try {
            identity = identityService.resolve(req);
        } catch (RuntimeException e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid authentication");
        }
        if (identity.userId() == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return identity;
    }

    private void requireCandidate(Identity identity) {
        if (!"CANDIDATE".equals(identity.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Candidate access required");
        }
    }

    private void requireStaff(Identity identity) {
        if (!"RECRUITER".equals(identity.role()) && !"ADMIN".equals(identity.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Recruiter or admin access required");
        }
    }

    private void requireOwnerOrStaff(Identity identity, UUID candidateId) {
        if ("CANDIDATE".equals(identity.role())) {
            if (!identity.userId().equals(candidateId)) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Not your profile");
            }
            return;
        }
        requireStaff(identity);
    }

    @GetMapping("/me")
    public ResponseEntity<CandidateDtos.ProfileResponse> myProfile(HttpServletRequest req) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.ok(candidateService.getProfile(identity.userId()));
    }

    @PutMapping("/me")
    public ResponseEntity<CandidateDtos.ProfileResponse> updateMyProfile(
            HttpServletRequest req, @Valid @RequestBody CandidateDtos.ProfileUpdateRequest body) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.ok(candidateService.updateProfile(identity.userId(), body));
    }

    @GetMapping
    public ResponseEntity<List<CandidateDtos.ProfileResponse>> search(
            HttpServletRequest req,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {
        Identity identity = require(req);
        requireStaff(identity);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        var pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
        var result = candidateService.searchProfiles(pageable);
        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(result.total()))
                .header("X-Page", String.valueOf(pageable.getPageNumber()))
                .header("X-Size", String.valueOf(pageable.getPageSize()))
                .body(new PageImpl<>(result.content(), pageable, result.total()).getContent());
    }

    @GetMapping("/{id}")
    public ResponseEntity<CandidateDtos.ProfileResponse> profileById(HttpServletRequest req, @PathVariable UUID id) {
        Identity identity = require(req);
        requireOwnerOrStaff(identity, id);
        CandidateDtos.ProfileResponse profile = candidateService.getProfile(id);
        if ("CANDIDATE".equals(identity.role())) {
            return ResponseEntity.ok(profile);
        }
        // Recruiters and admins see professional data, but not direct contact details.
        return ResponseEntity.ok(new CandidateDtos.ProfileResponse(
                profile.id(), profile.fullName(), profile.professionalTitle(), profile.summary(),
                null, null, profile.yearsExperience(), null, null, null, null, null, null,
                profile.profileCompletion(), profile.educations(), profile.experiences(), profile.skills(),
                profile.languages(), profile.certifications()));
    }

    @PostMapping("/me/educations")
    public ResponseEntity<CandidateDtos.EducationResponse> addEducation(
            HttpServletRequest req, @Valid @RequestBody CandidateDtos.EducationRequest body) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.status(HttpStatus.CREATED).body(candidateService.addEducation(identity.userId(), body));
    }

    @DeleteMapping("/me/educations/{itemId}")
    public ResponseEntity<Void> deleteEducation(HttpServletRequest req, @PathVariable UUID itemId) {
        Identity identity = require(req);
        requireCandidate(identity);
        candidateService.deleteEducation(identity.userId(), itemId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/me/experiences")
    public ResponseEntity<CandidateDtos.ExperienceResponse> addExperience(
            HttpServletRequest req, @Valid @RequestBody CandidateDtos.ExperienceRequest body) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.status(HttpStatus.CREATED).body(candidateService.addExperience(identity.userId(), body));
    }

    @DeleteMapping("/me/experiences/{itemId}")
    public ResponseEntity<Void> deleteExperience(HttpServletRequest req, @PathVariable UUID itemId) {
        Identity identity = require(req);
        requireCandidate(identity);
        candidateService.deleteExperience(identity.userId(), itemId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/me/skills")
    public ResponseEntity<CandidateDtos.SkillResponse> addSkill(
            HttpServletRequest req, @Valid @RequestBody CandidateDtos.SkillRequest body) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.status(HttpStatus.CREATED).body(candidateService.addSkill(identity.userId(), body));
    }

    @DeleteMapping("/me/skills/{itemId}")
    public ResponseEntity<Void> deleteSkill(HttpServletRequest req, @PathVariable UUID itemId) {
        Identity identity = require(req);
        requireCandidate(identity);
        candidateService.deleteSkill(identity.userId(), itemId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/me/languages")
    public ResponseEntity<CandidateDtos.LanguageResponse> addLanguage(
            HttpServletRequest req, @Valid @RequestBody CandidateDtos.LanguageRequest body) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.status(HttpStatus.CREATED).body(candidateService.addLanguage(identity.userId(), body));
    }

    @DeleteMapping("/me/languages/{itemId}")
    public ResponseEntity<Void> deleteLanguage(HttpServletRequest req, @PathVariable UUID itemId) {
        Identity identity = require(req);
        requireCandidate(identity);
        candidateService.deleteLanguage(identity.userId(), itemId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/me/certifications")
    public ResponseEntity<CandidateDtos.CertificationResponse> addCertification(
            HttpServletRequest req, @Valid @RequestBody CandidateDtos.CertificationRequest body) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.status(HttpStatus.CREATED).body(candidateService.addCertification(identity.userId(), body));
    }

    @DeleteMapping("/me/certifications/{itemId}")
    public ResponseEntity<Void> deleteCertification(HttpServletRequest req, @PathVariable UUID itemId) {
        Identity identity = require(req);
        requireCandidate(identity);
        candidateService.deleteCertification(identity.userId(), itemId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping(value = "/me/cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CandidateDtos.CvDocumentResponse> uploadCv(
            HttpServletRequest req, @RequestPart("file") MultipartFile file) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.status(HttpStatus.CREATED).body(cvService.upload(identity.userId(), file));
    }

    @GetMapping("/me/cv")
    public ResponseEntity<List<CandidateDtos.CvDocumentResponse>> myCvDocuments(HttpServletRequest req) {
        Identity identity = require(req);
        requireCandidate(identity);
        return ResponseEntity.ok(cvService.list(identity.userId()));
    }

    @GetMapping("/me/cv/{documentId}/download")
    public ResponseEntity<byte[]> downloadMyCv(HttpServletRequest req, @PathVariable UUID documentId) {
        Identity identity = require(req);
        requireCandidate(identity);
        CvDocument doc = cvService.getForOwner(identity.userId(), documentId);
        return download(doc);
    }

    @GetMapping("/cv/{documentId}/download")
    public ResponseEntity<byte[]> downloadCvAsStaff(HttpServletRequest req, @PathVariable UUID documentId) {
        Identity identity = require(req);
        requireStaff(identity);
        CvDocument doc = cvService.getAny(documentId);
        return download(doc);
    }

    private ResponseEntity<byte[]> download(CvDocument doc) {
        String fileName = doc.getOriginalFileName() == null ? "cv" : doc.getOriginalFileName().replace("\"", "");
        String contentType = doc.getContentType() == null ? MediaType.APPLICATION_OCTET_STREAM_VALUE : doc.getContentType();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(MediaType.parseMediaType(contentType))
                .body(cvService.download(doc));
    }
}
