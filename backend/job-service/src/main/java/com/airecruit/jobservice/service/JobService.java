package com.airecruit.jobservice.service;

import com.airecruit.jobservice.domain.Job;
import com.airecruit.jobservice.dto.JobDtos;
import com.airecruit.jobservice.exception.ApiException;
import com.airecruit.jobservice.repo.JobRepository;
import com.airecruit.jobservice.repo.JobSpecifications;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class JobService {
    public record JobSearchResult(List<JobDtos.JobResponse> content, long total) {}

    private final JobRepository jobRepository;

    public JobService(JobRepository jobRepository) { this.jobRepository = jobRepository; }

    @Transactional
    @CacheEvict(cacheNames = "jobSearch", allEntries = true)
    public JobDtos.JobResponse create(UUID recruiterId, String role, JobDtos.JobRequest req) {
        requireRecruiter(role);
        Job job = new Job();
        applyRequest(job, req);
        job.setRecruiterId(recruiterId);
        job.setStatus("DRAFT");
        jobRepository.save(job);
        return toResponse(job);
    }

    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = "jobDetail", key = "'job:' + #id"),
            @CacheEvict(cacheNames = "jobSearch", allEntries = true)
    })
    public JobDtos.JobResponse update(UUID id, UUID userId, String role, JobDtos.JobRequest req) {
        Job job = requireJob(id);
        requireOwnerOrAdmin(job, userId, role);
        applyRequest(job, req);
        jobRepository.save(job);
        return toResponse(job);
    }

    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = "jobDetail", key = "'job:' + #id"),
            @CacheEvict(cacheNames = "jobSearch", allEntries = true)
    })
    public JobDtos.JobResponse publish(UUID id, UUID userId, String role) {
        Job job = requireJob(id);
        requireOwnerOrAdmin(job, userId, role);
        job.setStatus("PUBLISHED");
        job.setPublishedAt(Instant.now());
        jobRepository.save(job);
        return toResponse(job);
    }

    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = "jobDetail", key = "'job:' + #id"),
            @CacheEvict(cacheNames = "jobSearch", allEntries = true)
    })
    public JobDtos.JobResponse close(UUID id, UUID userId, String role) {
        Job job = requireJob(id);
        requireOwnerOrAdmin(job, userId, role);
        job.setStatus("CLOSED");
        jobRepository.save(job);
        return toResponse(job);
    }

    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = "jobDetail", key = "'job:' + #id"),
            @CacheEvict(cacheNames = "jobSearch", allEntries = true)
    })
    public JobDtos.JobResponse moderate(UUID id, String action) {
        Job job = requireJob(id);
        if ("approve".equalsIgnoreCase(action)) job.setStatus("PUBLISHED");
        else if ("reject".equalsIgnoreCase(action)) job.setStatus("MODERATED");
        else throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown moderation action");
        jobRepository.save(job);
        return toResponse(job);
    }

    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = "jobDetail", key = "'job:' + #id"),
            @CacheEvict(cacheNames = "jobSearch", allEntries = true)
    })
    public void delete(UUID id, UUID userId, String role) {
        Job job = requireJob(id);
        requireOwnerOrAdmin(job, userId, role);
        jobRepository.delete(job);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "jobDetail", key = "'job:' + #id")
    public JobDtos.JobResponse get(UUID id) { return toResponse(requireJob(id)); }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "jobSearch", key =
            "#pageable.pageNumber + ':' + #pageable.pageSize + ':' + (#q?:'') + ':' + (#location?:'') + ':' + (#workMode?:'') + ':' + (#employmentType?:'') + ':' + (#status?:'') + ':' + (#skill?:'')")
    public JobSearchResult search(String q, String location, String workMode, String employmentType,
                                  String status, String skill, Pageable pageable) {
        Specification<Job> spec = JobSpecifications.search(q, location, workMode, employmentType, status, skill);
        Page<Job> page = jobRepository.findAll(spec, pageable);
        return new JobSearchResult(page.getContent().stream().map(this::toResponse).toList(), page.getTotalElements());
    }

    @Transactional(readOnly = true)
    public Page<JobDtos.JobResponse> mine(UUID recruiterId, Pageable pageable) {
        return jobRepository.findByRecruiterId(recruiterId, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Job requireJobEntity(UUID id) { return requireJob(id); }

    private Job requireJob(UUID id) {
        return jobRepository.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Job not found"));
    }

    private void requireRecruiter(String role) {
        if (!"RECRUITER".equals(role) && !"ADMIN".equals(role)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only recruiters can manage jobs");
        }
    }

    private void requireOwnerOrAdmin(Job job, UUID userId, String role) {
        if ("ADMIN".equals(role)) return;
        if (!job.getRecruiterId().equals(userId)) throw new ApiException(HttpStatus.FORBIDDEN, "Not your job offer");
    }

    private void applyRequest(Job job, JobDtos.JobRequest req) {
        job.setCompanyName(req.companyName());
        job.setTitle(req.title());
        job.setDescription(req.description());
        job.setLocation(req.location());
        job.setWorkMode(req.workMode() == null ? "ONSITE" : req.workMode());
        job.setEmploymentType(req.employmentType() == null ? "FULL_TIME" : req.employmentType());
        job.setMinSalary(req.minSalary());
        job.setMaxSalary(req.maxSalary());
        job.setCurrency(req.currency() == null ? "DZD" : req.currency());
        job.setMinExperienceYears(req.minExperienceYears() == null ? 0 : req.minExperienceYears());
        job.setEducationLevel(req.educationLevel());
        job.setApplicationDeadline(req.applicationDeadline());
        job.setRequiredSkills(req.requiredSkills());
        job.setCategories(req.categories());
    }

    private JobDtos.JobResponse toResponse(Job j) {
        return new JobDtos.JobResponse(j.getId(), j.getRecruiterId(), j.getCompanyName(), j.getTitle(), j.getDescription(),
                j.getLocation(), j.getWorkMode(), j.getEmploymentType(), j.getMinSalary(), j.getMaxSalary(), j.getCurrency(),
                j.getMinExperienceYears(), j.getEducationLevel(), j.getStatus(), j.getApplicationDeadline(), j.getPublishedAt(),
                j.getCreatedAt(), List.copyOf(j.getRequiredSkills()), List.copyOf(j.getCategories()));
    }
}
