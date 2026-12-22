package com.airecruit.jobservice.repo;

import com.airecruit.jobservice.domain.Job;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

public final class JobSpecifications {
    private JobSpecifications() {}

    public static Specification<Job> search(String q, String location, String workMode,
                                            String employmentType, String status, String skill) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(status)) {
                predicates.add(cb.equal(cb.upper(root.get("status")), status.trim().toUpperCase()));
            }

            if (StringUtils.hasText(q)) {
                String like = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), like),
                        cb.like(cb.lower(root.get("companyName")), like),
                        cb.like(cb.lower(root.get("description")), like)));
            }
            if (StringUtils.hasText(location)) {
                predicates.add(cb.like(cb.lower(root.get("location")), "%" + location.trim().toLowerCase() + "%"));
            }
            if (StringUtils.hasText(workMode)) {
                predicates.add(cb.equal(cb.upper(root.get("workMode")), workMode.trim().toUpperCase()));
            }
            if (StringUtils.hasText(employmentType)) {
                predicates.add(cb.equal(cb.upper(root.get("employmentType")), employmentType.trim().toUpperCase()));
            }
            if (StringUtils.hasText(skill)) {
                var skillJoin = root.<Job, String>join("requiredSkills");
                predicates.add(cb.equal(cb.lower(skillJoin), skill.trim().toLowerCase()));
                query.distinct(true);
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
