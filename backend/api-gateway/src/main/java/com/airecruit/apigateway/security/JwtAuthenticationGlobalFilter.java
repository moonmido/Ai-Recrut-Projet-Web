package com.airecruit.apigateway.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Component
public class JwtAuthenticationGlobalFilter implements GlobalFilter, Ordered {
    private static final List<String> PUBLIC_PATTERNS = List.of(
            "/actuator/**",
            "/v3/api-docs/**",
            "/swagger-ui/**",
            "/fallback/**"
    );
    private static final List<String> PUBLIC_AUTH_ENDPOINTS = List.of(
            "/api/v1/auth/register",
            "/api/v1/auth/login",
            "/api/v1/auth/refresh"
    );
    private final JwtService jwtService;
    private final AntPathMatcher matcher = new AntPathMatcher();

    public JwtAuthenticationGlobalFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();
        HttpMethod method = exchange.getRequest().getMethod();
        if (HttpMethod.OPTIONS.equals(method) || isPublic(path) || isPublicAuth(path, method) || isPublicGetJobs(path, method)) {
            return chain.filter(exchange);
        }
        String auth = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (auth == null || !auth.startsWith("Bearer ")) {
            return unauthorized(exchange, "Missing or invalid Authorization header");
        }
        try {
            Claims claims = jwtService.parse(auth.substring(7));
            ServerWebExchange mutated = exchange.mutate().request(r -> r.headers(h -> {
                h.set("X-User-Id", String.valueOf(claims.getSubject()));
                h.set("X-User-Role", String.valueOf(claims.get("role")));
                h.set("X-User-Email", String.valueOf(claims.get("email")));
            })).build();
            return chain.filter(mutated);
        } catch (JwtException | IllegalArgumentException e) {
            return unauthorized(exchange, "Invalid or expired token");
        }
    }

    private boolean isPublic(String path) {
        return PUBLIC_PATTERNS.stream().anyMatch(p -> matcher.match(p, path));
    }

    private boolean isPublicAuth(String path, HttpMethod method) {
        return HttpMethod.POST.equals(method) && PUBLIC_AUTH_ENDPOINTS.contains(path);
    }

    private boolean isPublicGetJobs(String path, HttpMethod method) {
        return HttpMethod.GET.equals(method) && (matcher.match("/api/v1/jobs", path) || matcher.match("/api/v1/jobs/*", path));
    }

    private Mono<Void> unauthorized(ServerWebExchange exchange, String message) {
        exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String body = "{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"" + message.replace("\"", "'") +
                "\",\"path\":\"" + exchange.getRequest().getURI().getPath() + "\"}";
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        return exchange.getResponse().writeWith(Mono.just(exchange.getResponse().bufferFactory().wrap(bytes)));
    }

    @Override
    public int getOrder() { return -1; }
}
