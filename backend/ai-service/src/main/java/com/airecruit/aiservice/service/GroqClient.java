package com.airecruit.aiservice.service;

public interface GroqClient {
    /**
     * Sends a prompt to Groq and returns the raw assistant content.
     * Implementations must validate HTTP success, handle timeouts, retry only transient failures,
     * and log token usage when available. Never return fabricated content on failure.
     */
    String complete(String prompt);
}
