package com.airecruit.applicationservice.service;

import com.airecruit.applicationservice.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Set;

@Component
public class StatusTransitionValidator {
    private static final Map<String, Set<String>> ALLOWED = Map.of(
            "PENDING", Set.of("UNDER_REVIEW", "REJECTED", "WITHDRAWN"),
            "UNDER_REVIEW", Set.of("SHORTLISTED", "INTERVIEW", "REJECTED", "WITHDRAWN"),
            "SHORTLISTED", Set.of("INTERVIEW", "ACCEPTED", "REJECTED", "WITHDRAWN"),
            "INTERVIEW", Set.of("ACCEPTED", "REJECTED", "WITHDRAWN"),
            "ACCEPTED", Set.of(),
            "REJECTED", Set.of(),
            "WITHDRAWN", Set.of());

    public void validate(String from, String to) {
        Set<String> allowed = ALLOWED.get(from);
        if (allowed == null || !allowed.contains(to)) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Invalid status transition: " + from + " -> " + to);
        }
    }

    public boolean isValidStatus(String status) { return ALLOWED.containsKey(status); }
}
