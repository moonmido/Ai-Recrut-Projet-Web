package com.airecruit.candidateservice.repo;

import com.airecruit.candidateservice.domain.CvDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CvDocumentRepository extends JpaRepository<CvDocument, UUID> {
    List<CvDocument> findByCandidateIdOrderByUploadedAtDesc(UUID candidateId);
}
