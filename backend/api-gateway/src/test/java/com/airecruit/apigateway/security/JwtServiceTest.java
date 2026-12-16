package com.airecruit.apigateway.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {
    @Test
    void parsesValidToken() {
        String secret = "test-secret-test-secret-test-secret-test-secret-123456";
        JwtService service = new JwtService(secret);
        SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        String token = Jwts.builder()
                .subject("user-1")
                .claims(Map.of("role", "CANDIDATE", "email", "a@b.com"))
                .issuedAt(Date.from(Instant.now()))
                .expiration(Date.from(Instant.now().plusSeconds(300)))
                .signWith(key)
                .compact();

        var claims = service.parse(token);
        assertEquals("user-1", claims.getSubject());
        assertEquals("CANDIDATE", claims.get("role"));
        assertEquals("a@b.com", claims.get("email"));
    }
}
