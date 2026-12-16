package com.airecruit.authservice.repo;
import com.airecruit.authservice.domain.RefreshToken;
import com.airecruit.authservice.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {
    Optional<RefreshToken> findByTokenHashAndRevokedAtIsNull(String tokenHash);
    void deleteByUser(User user);
}
