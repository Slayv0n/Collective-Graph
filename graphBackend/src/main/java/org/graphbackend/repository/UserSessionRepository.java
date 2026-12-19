package org.graphbackend.repository;

import org.graphbackend.entities.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserSessionRepository extends JpaRepository<UserSession, Integer> {
    Optional<UserSession> findByUserIdAndTokenHash(Integer userId, String tokenHash);
    boolean existsByUserIdAndTokenHash(Integer userId, String tokenHash);
    void deleteByUserIdAndTokenHash(Integer userId, String tokenHash);
}
