package com.airecruit.candidateservice.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

@Component
public class RequestIdentityService {
    private final SecretKey key;

    public RequestIdentityService(@Value("${app.jwt.secret}") String secret) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public Identity resolve(HttpServletRequest request) {
        String userId = request.getHeader("X-User-Id");
        String role = request.getHeader("X-User-Role");
        String email = request.getHeader("X-User-Email");
        if ((userId == null || userId.isBlank()) || (role == null || role.isBlank())) {
            String auth = request.getHeader("Authorization");
            if (auth == null || !auth.startsWith("Bearer ")) {
                return new Identity(null, "ANONYMOUS", email);
            }
            Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(auth.substring(7)).getPayload();
            userId = claims.getSubject();
            role = String.valueOf(claims.get("role"));
            email = String.valueOf(claims.get("email"));
        }
        return new Identity(UUID.fromString(userId), role, email);
    }
}
