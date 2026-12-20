package com.airecruit.candidateservice.service;

import com.airecruit.candidateservice.domain.*;
import com.airecruit.candidateservice.dto.CandidateDtos;
import com.airecruit.candidateservice.exception.ApiException;
import com.airecruit.candidateservice.repo.*;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class CandidateService {
    public record CandidateSearchResult(List<CandidateDtos.ProfileResponse> content, long total) {}

    private final CandidateRepository candidateRepository;
    private final EducationRepository educationRepository;
    private final ExperienceRepository experienceRepository;
    private final SkillRepository skillRepository;
    private final LanguageRepository languageRepository;
    private final CertificationRepository certificationRepository;

    public CandidateService(CandidateRepository candidateRepository, EducationRepository educationRepository,
                            ExperienceRepository experienceRepository, SkillRepository skillRepository,
                            LanguageRepository languageRepository, CertificationRepository certificationRepository) {
        this.candidateRepository = candidateRepository;
        this.educationRepository = educationRepository;
        this.experienceRepository = experienceRepository;
        this.skillRepository = skillRepository;
        this.languageRepository = languageRepository;
        this.certificationRepository = certificationRepository;
    }

    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public void initProfile(UUID userId, String email, String fullName) {
        if (candidateRepository.existsById(userId)) return;
        CandidateProfile profile = new CandidateProfile();
        profile.setId(userId);
        profile.setFullName(fullName == null || fullName.isBlank() ? email : fullName);
        profile.setProfileCompletion(5);
        candidateRepository.save(profile);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "candidateDetail", key = "'candidate:' + #id")
    public CandidateDtos.ProfileResponse getProfile(UUID id) {
        CandidateProfile p = candidateRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Candidate profile not found"));
        return toResponse(p);
    }

    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public CandidateDtos.ProfileResponse updateProfile(UUID id, CandidateDtos.ProfileUpdateRequest req) {
        CandidateProfile p = candidateRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Candidate profile not found"));
        if (req.fullName() != null) p.setFullName(req.fullName());
        if (req.professionalTitle() != null) p.setProfessionalTitle(req.professionalTitle());
        if (req.summary() != null) p.setSummary(req.summary());
        if (req.phone() != null) p.setPhone(req.phone());
        if (req.location() != null) p.setLocation(req.location());
        if (req.yearsExperience() != null) p.setYearsExperience(req.yearsExperience());
        if (req.preferredJobType() != null) p.setPreferredJobType(req.preferredJobType());
        if (req.preferredWorkMode() != null) p.setPreferredWorkMode(req.preferredWorkMode());
        if (req.preferredLocation() != null) p.setPreferredLocation(req.preferredLocation());
        if (req.linkedinUrl() != null) p.setLinkedinUrl(req.linkedinUrl());
        if (req.githubUrl() != null) p.setGithubUrl(req.githubUrl());
        if (req.portfolioUrl() != null) p.setPortfolioUrl(req.portfolioUrl());
        p.setProfileCompletion(computeCompletion(p));
        candidateRepository.save(p);
        return toResponse(p);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "candidateSearch", key = "'page:' + #pageable.pageNumber + ':' + #pageable.pageSize")
    public CandidateSearchResult searchProfiles(Pageable pageable) {
        Page<CandidateProfile> page = candidateRepository.findAll(pageable);
        return new CandidateSearchResult(toResponses(page.getContent()), page.getTotalElements());
    }

    private List<CandidateDtos.ProfileResponse> toResponses(List<CandidateProfile> profiles) {
        List<UUID> ids = profiles.stream().map(CandidateProfile::getId).toList();
        Map<UUID, List<Education>> edus = groupByCandidate(educationRepository.findByCandidateIdIn(ids));
        Map<UUID, List<Experience>> exps = groupByCandidate(experienceRepository.findByCandidateIdIn(ids));
        Map<UUID, List<Skill>> skills = groupByCandidate(skillRepository.findByCandidateIdIn(ids));
        Map<UUID, List<Language>> langs = groupByCandidate(languageRepository.findByCandidateIdIn(ids));
        Map<UUID, List<Certification>> certs = groupByCandidate(certificationRepository.findByCandidateIdIn(ids));

        return profiles.stream().map(p -> new CandidateDtos.ProfileResponse(
                p.getId(), p.getFullName(), p.getProfessionalTitle(), p.getSummary(),
                p.getPhone(), p.getLocation(), p.getYearsExperience(), p.getPreferredJobType(),
                p.getPreferredWorkMode(), p.getPreferredLocation(), p.getLinkedinUrl(),
                p.getGithubUrl(), p.getPortfolioUrl(), p.getProfileCompletion(),
                edus.getOrDefault(p.getId(), List.of()).stream()
                        .map(e -> new CandidateDtos.EducationResponse(e.getId(), e.getSchool(), e.getDegree(), e.getField(),
                                e.getStartDate(), e.getEndDate(), e.getDescription())).toList(),
                exps.getOrDefault(p.getId(), List.of()).stream()
                        .map(e -> new CandidateDtos.ExperienceResponse(e.getId(), e.getCompany(), e.getPosition(), e.getLocation(),
                                e.getStartDate(), e.getEndDate(), e.isCurrent(), e.getDescription())).toList(),
                skills.getOrDefault(p.getId(), List.of()).stream()
                        .map(s -> new CandidateDtos.SkillResponse(s.getId(), s.getSkill(), s.getLevel())).toList(),
                langs.getOrDefault(p.getId(), List.of()).stream()
                        .map(l -> new CandidateDtos.LanguageResponse(l.getId(), l.getLanguage(), l.getProficiency())).toList(),
                certs.getOrDefault(p.getId(), List.of()).stream()
                        .map(c -> new CandidateDtos.CertificationResponse(c.getId(), c.getName(), c.getIssuer(),
                                c.getIssueYear(), c.getUrl())).toList()
        )).toList();
    }

    private <T extends ProfileItem> Map<UUID, List<T>> groupByCandidate(List<T> items) {
        return items.stream().collect(Collectors.groupingBy(ProfileItem::getCandidateId));
    }

    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public CandidateDtos.EducationResponse addEducation(UUID id, CandidateDtos.EducationRequest req) {
        CandidateProfile p = requireProfile(id);
        Education e = new Education();
        e.setCandidateId(p.getId());
        e.setSchool(req.school()); e.setDegree(req.degree()); e.setField(req.field());
        e.setStartDate(req.startDate()); e.setEndDate(req.endDate()); e.setDescription(req.description());
        educationRepository.save(e);
        return new CandidateDtos.EducationResponse(e.getId(), e.getSchool(), e.getDegree(), e.getField(), e.getStartDate(), e.getEndDate(), e.getDescription());
    }

    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public CandidateDtos.ExperienceResponse addExperience(UUID id, CandidateDtos.ExperienceRequest req) {
        CandidateProfile p = requireProfile(id);
        Experience e = new Experience();
        e.setCandidateId(p.getId());
        e.setCompany(req.company()); e.setPosition(req.position()); e.setLocation(req.location());
        e.setStartDate(req.startDate()); e.setEndDate(req.endDate());
        e.setCurrent(Boolean.TRUE.equals(req.current())); e.setDescription(req.description());
        experienceRepository.save(e);
        return new CandidateDtos.ExperienceResponse(e.getId(), e.getCompany(), e.getPosition(), e.getLocation(), e.getStartDate(), e.getEndDate(), e.isCurrent(), e.getDescription());
    }

    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public CandidateDtos.SkillResponse addSkill(UUID id, CandidateDtos.SkillRequest req) {
        CandidateProfile p = requireProfile(id);
        Skill s = new Skill();
        s.setCandidateId(p.getId()); s.setSkill(req.skill()); s.setLevel(req.level());
        skillRepository.save(s);
        return new CandidateDtos.SkillResponse(s.getId(), s.getSkill(), s.getLevel());
    }

    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public CandidateDtos.LanguageResponse addLanguage(UUID id, CandidateDtos.LanguageRequest req) {
        CandidateProfile p = requireProfile(id);
        Language l = new Language();
        l.setCandidateId(p.getId()); l.setLanguage(req.language()); l.setProficiency(req.proficiency());
        languageRepository.save(l);
        return new CandidateDtos.LanguageResponse(l.getId(), l.getLanguage(), l.getProficiency());
    }

    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public CandidateDtos.CertificationResponse addCertification(UUID id, CandidateDtos.CertificationRequest req) {
        CandidateProfile p = requireProfile(id);
        Certification c = new Certification();
        c.setCandidateId(p.getId()); c.setName(req.name()); c.setIssuer(req.issuer());
        c.setIssueYear(req.issueYear()); c.setUrl(req.url());
        certificationRepository.save(c);
        return new CandidateDtos.CertificationResponse(c.getId(), c.getName(), c.getIssuer(), c.getIssueYear(), c.getUrl());
    }

    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public void deleteSkill(UUID candidateId, UUID itemId) { deleteItem(skillRepository, candidateId, itemId); }
    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public void deleteEducation(UUID candidateId, UUID itemId) { deleteItem(educationRepository, candidateId, itemId); }
    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public void deleteExperience(UUID candidateId, UUID itemId) { deleteItem(experienceRepository, candidateId, itemId); }
    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public void deleteLanguage(UUID candidateId, UUID itemId) { deleteItem(languageRepository, candidateId, itemId); }
    @Transactional
    @CacheEvict(cacheNames = {"candidateDetail", "candidateSearch"}, allEntries = true)
    public void deleteCertification(UUID candidateId, UUID itemId) { deleteItem(certificationRepository, candidateId, itemId); }

    private <T extends ProfileItem> void deleteItem(JpaRepository<T, UUID> repo, UUID candidateId, UUID itemId) {
        T item = repo.findById(itemId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Item not found"));
        if (!item.getCandidateId().equals(candidateId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your resource");
        }
        repo.delete(item);
    }

    private CandidateProfile requireProfile(UUID id) {
        return candidateRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Candidate profile not found"));
    }

    private int computeCompletion(CandidateProfile p) {
        int score = 0;
        if (notBlank(p.getFullName())) score += 10;
        if (notBlank(p.getProfessionalTitle())) score += 10;
        if (notBlank(p.getSummary())) score += 15;
        if (notBlank(p.getPhone())) score += 5;
        if (notBlank(p.getLocation())) score += 5;
        if (p.getYearsExperience() != null && p.getYearsExperience() > 0) score += 10;
        if (!skillRepository.findByCandidateId(p.getId()).isEmpty()) score += 15;
        if (!experienceRepository.findByCandidateId(p.getId()).isEmpty()) score += 15;
        if (!educationRepository.findByCandidateId(p.getId()).isEmpty()) score += 10;
        if (!languageRepository.findByCandidateId(p.getId()).isEmpty()) score += 5;
        return Math.min(100, score);
    }

    private boolean notBlank(String s) { return s != null && !s.isBlank(); }

    private CandidateDtos.ProfileResponse toResponse(CandidateProfile p) {
        UUID id = p.getId();
        List<CandidateDtos.EducationResponse> edus = educationRepository.findByCandidateId(id).stream()
                .map(e -> new CandidateDtos.EducationResponse(e.getId(), e.getSchool(), e.getDegree(), e.getField(), e.getStartDate(), e.getEndDate(), e.getDescription())).toList();
        List<CandidateDtos.ExperienceResponse> exps = experienceRepository.findByCandidateId(id).stream()
                .map(e -> new CandidateDtos.ExperienceResponse(e.getId(), e.getCompany(), e.getPosition(), e.getLocation(), e.getStartDate(), e.getEndDate(), e.isCurrent(), e.getDescription())).toList();
        List<CandidateDtos.SkillResponse> skills = skillRepository.findByCandidateId(id).stream()
                .map(s -> new CandidateDtos.SkillResponse(s.getId(), s.getSkill(), s.getLevel())).toList();
        List<CandidateDtos.LanguageResponse> langs = languageRepository.findByCandidateId(id).stream()
                .map(l -> new CandidateDtos.LanguageResponse(l.getId(), l.getLanguage(), l.getProficiency())).toList();
        List<CandidateDtos.CertificationResponse> certs = certificationRepository.findByCandidateId(id).stream()
                .map(c -> new CandidateDtos.CertificationResponse(c.getId(), c.getName(), c.getIssuer(), c.getIssueYear(), c.getUrl())).toList();
        return new CandidateDtos.ProfileResponse(id, p.getFullName(), p.getProfessionalTitle(), p.getSummary(), p.getPhone(), p.getLocation(),
                p.getYearsExperience(), p.getPreferredJobType(), p.getPreferredWorkMode(), p.getPreferredLocation(), p.getLinkedinUrl(),
                p.getGithubUrl(), p.getPortfolioUrl(), p.getProfileCompletion(), edus, exps, skills, langs, certs);
    }
}
