package com.airecruit.aiservice.service;

import com.airecruit.aiservice.exception.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import reactor.netty.http.client.HttpClient;
import reactor.util.retry.Retry;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
public class GroqWebClient implements GroqClient {
    private static final Logger log = LoggerFactory.getLogger(GroqWebClient.class);
    private final WebClient webClient;
    private final String apiKey;
    private final String model;
    private final ObjectMapper mapper;
    private final int maxRetries;

    @org.springframework.beans.factory.annotation.Autowired
    public GroqWebClient(@Value("${app.groq.api-key}") String apiKey,
                         @Value("${app.groq.model}") String model,
                         @Value("${app.groq.base-url}") String baseUrl,
                         @Value("${app.groq.connect-timeout-ms}") int connectTimeoutMs,
                         @Value("${app.groq.read-timeout-ms}") int readTimeoutMs,
                         @Value("${app.groq.max-retries}") int maxRetries,
                         ObjectMapper mapper) {
        this.apiKey = apiKey;
        this.model = model;
        this.mapper = mapper;
        this.maxRetries = maxRetries;
        HttpClient httpClient = HttpClient.create()
                .responseTimeout(Duration.ofMillis(readTimeoutMs));
        this.webClient = WebClient.builder()
                .baseUrl(baseUrl)
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    // Package-private constructor used by automated tests to inject a mocked WebClient.
    GroqWebClient(WebClient webClient, String apiKey, String model, ObjectMapper mapper, int maxRetries) {
        this.webClient = webClient;
        this.apiKey = apiKey;
        this.model = model;
        this.mapper = mapper;
        this.maxRetries = maxRetries;
    }

    @Override
    public String complete(String prompt) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new ApiException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                    "Groq API key is not configured. Set GROQ_API_KEY.");
        }
        Map<String, Object> body = Map.of(
                "model", model,
                "messages", List.of(Map.of("role", "user", "content", prompt)),
                "temperature", 0.2,
                "max_tokens", 4096,
                "response_format", Map.of("type", "json_object"));

        try {
            ResponseEntity<String> response = webClient.post()
                    .uri("/chat/completions")
                    .bodyValue(body)
                    .retrieve()
                    .onStatus(HttpStatusCode::isError, clientResponse -> {
                        int code = clientResponse.statusCode().value();
                        // Retry only transient failures (429, 5xx).
                        if (code == 429 || code >= 500) {
                            return clientResponse.bodyToMono(String.class).defaultIfEmpty("")
                                    .flatMap(b -> Mono.error(new TransientGroqException(code, b)));
                        }
                        return clientResponse.bodyToMono(String.class).defaultIfEmpty("")
                                .flatMap(b -> Mono.error(new ApiException(
                                        org.springframework.http.HttpStatus.BAD_GATEWAY,
                                        "Groq provider rejected the request (HTTP " + code + ")")));
                    })
                    .toEntity(String.class)
                    .retryWhen(Retry.backoff(maxRetries, Duration.ofMillis(500))
                            .filter(t -> t instanceof TransientGroqException
                                    || t instanceof java.util.concurrent.TimeoutException
                                    || t instanceof java.io.IOException)
                            .maxBackoff(Duration.ofSeconds(4)))
                    .block(Duration.ofMillis(30000));

            if (response == null || response.getBody() == null) {
                throw new ApiException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                        "Empty response from Groq provider");
            }
            JsonNode root = mapper.readTree(response.getBody());
            JsonNode usage = root.path("usage");
            if (!usage.isMissingNode()) {
                log.info("Groq token usage prompt={} completion={} total={}",
                        usage.path("prompt_tokens").asInt(0),
                        usage.path("completion_tokens").asInt(0),
                        usage.path("total_tokens").asInt(0));
            }
            JsonNode content = root.path("choices").path(0).path("message").path("content");
            if (content.isMissingNode() || content.isNull() || content.asText().isBlank()) {
                throw new ApiException(org.springframework.http.HttpStatus.BAD_GATEWAY,
                        "Groq response contained no analysis content");
            }
            return content.asText();
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Groq request failed: {}", e.getMessage());
            throw new ApiException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                    "Groq provider unavailable. Analysis was not performed.");
        }
    }

    private static class TransientGroqException extends RuntimeException {
        TransientGroqException(int code, String body) {
            super("Transient Groq failure (HTTP " + code + "): " + (body == null ? "" : body.substring(0, Math.min(200, body.length()))));
        }
    }
}
