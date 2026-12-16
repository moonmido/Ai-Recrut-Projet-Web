package com.airecruit.applicationservice.client;

import com.airecruit.applicationservice.dto.ApplicationDtos;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(name = "ai-service", path = "/internal/ai")
public interface AiClient {
    @PostMapping("/match")
    ApplicationDtos.MatchResponse match(@RequestHeader("X-Internal-Api-Key") String key, @RequestBody ApplicationDtos.MatchRequest request);
}
