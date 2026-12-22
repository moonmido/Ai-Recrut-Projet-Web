package com.airecruit.jobservice.service;

import com.airecruit.jobservice.domain.Job;
import com.airecruit.jobservice.dto.JobDtos;
import com.airecruit.jobservice.exception.ApiException;
import com.airecruit.jobservice.repo.JobRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JobServiceTest {
    @Mock JobRepository jobRepository;

    private JobDtos.JobRequest req() {
        return new JobDtos.JobRequest("ACME", "Java Dev", "Spring Boot job", "Algiers", "REMOTE", "FULL_TIME",
                null, null, "DZD", 2, "Bachelor", null, List.of("Java", "Spring Boot"), List.of("IT"));
    }

    @Test
    void candidateCannotCreateJob() {
        JobService service = new JobService(jobRepository);
        assertThrows(ApiException.class, () -> service.create(UUID.randomUUID(), "CANDIDATE", req()));
    }

    @Test
    void recruiterCannotModifyAnotherRecruitersJob() {
        Job job = new Job();
        job.setId(UUID.randomUUID());
        job.setRecruiterId(UUID.randomUUID());
        when(jobRepository.findById(job.getId())).thenReturn(Optional.of(job));
        JobService service = new JobService(jobRepository);
        assertThrows(ApiException.class, () -> service.update(job.getId(), UUID.randomUUID(), "RECRUITER", req()));
    }

    @Test
    void publishSetsPublishedStatus() {
        Job job = new Job();
        job.setId(UUID.randomUUID());
        UUID owner = UUID.randomUUID();
        job.setRecruiterId(owner);
        when(jobRepository.findById(job.getId())).thenReturn(Optional.of(job));
        when(jobRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        JobDtos.JobResponse res = new JobService(jobRepository).publish(job.getId(), owner, "RECRUITER");
        assertEquals("PUBLISHED", res.status());
        assertNotNull(res.publishedAt());
    }

    @Test
    void searchFiltersBySkill() {
        Job job = new Job();
        job.setId(UUID.randomUUID());
        job.setTitle("Java Dev");
        job.setCompanyName("ACME");
        job.setRequiredSkills(List.of("Java", "Spring"));
        when(jobRepository.findAll(any(Specification.class), any(org.springframework.data.domain.Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(job)));
        var result = new JobService(jobRepository).search(null, null, null, null, null, "java", PageRequest.of(0, 10));
        assertEquals(1, result.total());
        assertEquals("Java Dev", result.content().get(0).title());
    }
}
