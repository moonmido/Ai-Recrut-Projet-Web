package com.airecruit.aiservice.service;

import com.airecruit.aiservice.exception.ApiException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import static org.junit.jupiter.api.Assertions.*;

class GroqWebClientTest {
    private static final String OK_BODY = """
            {"choices":[{"message":{"content":"{\\"score\\":80}"}}],
             "usage":{"prompt_tokens":10,"completion_tokens":5,"total_tokens":15}}
            """;

    @Test
    void parsesGroqResponse() {
        WebClient webClient = WebClient.builder().exchangeFunction(request ->
                Mono.just(ClientResponse.create(HttpStatus.OK)
                        .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                        .body(OK_BODY).build())).build();
        GroqWebClient client = new GroqWebClient(webClient, "test-key", "test-model", new ObjectMapper(), 0);
        assertEquals("{\"score\":80}", client.complete("prompt"));
    }

    @Test
    void missingApiKeyFailsExplicitly() {
        WebClient webClient = WebClient.builder().exchangeFunction(request -> Mono.error(new AssertionError("must not call"))).build();
        GroqWebClient client = new GroqWebClient(webClient, "", "test-model", new ObjectMapper(), 0);
        ApiException ex = assertThrows(ApiException.class, () -> client.complete("prompt"));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatus());
    }

    @Test
    void nonTransientClientErrorIsNotRetried() {
        WebClient webClient = WebClient.builder().exchangeFunction(request ->
                Mono.just(ClientResponse.create(HttpStatus.BAD_REQUEST).body("bad request").build())).build();
        GroqWebClient client = new GroqWebClient(webClient, "test-key", "test-model", new ObjectMapper(), 2);
        ApiException ex = assertThrows(ApiException.class, () -> client.complete("prompt"));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatus());
    }
}
