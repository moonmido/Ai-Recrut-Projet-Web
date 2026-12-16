package com.airecruit.candidateservice.service;

import com.airecruit.candidateservice.domain.CandidateProfile;
import com.airecruit.candidateservice.domain.CvDocument;
import com.airecruit.candidateservice.dto.CandidateDtos;
import com.airecruit.candidateservice.exception.ApiException;
import com.airecruit.candidateservice.repo.CandidateRepository;
import com.airecruit.candidateservice.repo.CvDocumentRepository;
import org.apache.tika.Tika;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class CvService {
    private static final long MAX_SIZE = 10L * 1024 * 1024;
    private final CvDocumentRepository cvRepository;
    private final CandidateRepository candidateRepository;
    private final Path storagePath;
    private final Tika tika = new Tika();

    public CvService(CvDocumentRepository cvRepository, CandidateRepository candidateRepository,
                     @Value("${app.cv-storage-path}") String storagePath) {
        this.cvRepository = cvRepository;
        this.candidateRepository = candidateRepository;
        this.storagePath = Path.of(storagePath);
    }

    @Transactional
    public CandidateDtos.CvDocumentResponse upload(UUID candidateId, MultipartFile file) {
        CandidateProfile profile = candidateRepository.findById(candidateId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Candidate profile not found"));
        if (file == null || file.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "File is empty");
        if (file.getSize() > MAX_SIZE) throw new ApiException(HttpStatus.BAD_REQUEST, "File exceeds 10MB limit");

        String original = file.getOriginalFilename() == null ? "cv" : file.getOriginalFilename();
        String lower = original.toLowerCase(Locale.ROOT);
        boolean pdf = lower.endsWith(".pdf");
        boolean docx = lower.endsWith(".docx");
        if (!pdf && !docx) throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "Only PDF and DOCX files are supported");

        String ext = pdf ? ".pdf" : ".docx";
        String stored = UUID.randomUUID() + ext;
        String text;
        try {
            Files.createDirectories(storagePath);
            Path target = storagePath.resolve(stored);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
            try (InputStream in2 = Files.newInputStream(target)) {
                text = tika.parseToString(in2);
            }
        } catch (IOException | org.apache.tika.exception.TikaException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Could not store or extract CV");
        }
        if (text == null || text.isBlank() || text.trim().length() < 30) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "CV text extraction produced no meaningful content");
        }

        CvDocument doc = new CvDocument();
        doc.setCandidateId(profile.getId());
        doc.setOriginalFileName(original);
        doc.setStoredFileName(stored);
        doc.setContentType(file.getContentType());
        doc.setSizeBytes(file.getSize());
        doc.setStoragePath(storagePath.resolve(stored).toAbsolutePath().toString());
        doc.setExtractedText(text);
        cvRepository.save(doc);
        return toResponse(doc);
    }

    @Transactional(readOnly = true)
    public List<CandidateDtos.CvDocumentResponse> list(UUID candidateId) {
        return cvRepository.findByCandidateIdOrderByUploadedAtDesc(candidateId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CvDocument getForOwner(UUID candidateId, UUID documentId) {
        CvDocument doc = cvRepository.findById(documentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CV not found"));
        if (!doc.getCandidateId().equals(candidateId)) throw new ApiException(HttpStatus.FORBIDDEN, "Not your CV");
        return doc;
    }

    @Transactional(readOnly = true)
    public CvDocument getAny(UUID documentId) {
        return cvRepository.findById(documentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CV not found"));
    }

    @Transactional(readOnly = true)
    public byte[] download(CvDocument doc) {
        try {
            return Files.readAllBytes(Path.of(doc.getStoragePath()));
        } catch (IOException e) {
            throw new ApiException(HttpStatus.NOT_FOUND, "CV file missing on storage");
        }
    }

    @Transactional(readOnly = true)
    public String extractedText(CvDocument doc) {
        return doc.getExtractedText();
    }

    private CandidateDtos.CvDocumentResponse toResponse(CvDocument doc) {
        return new CandidateDtos.CvDocumentResponse(doc.getId(), doc.getCandidateId(), doc.getOriginalFileName(),
                doc.getContentType(), doc.getSizeBytes(), doc.getUploadedAt());
    }
}
