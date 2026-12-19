package org.graphbackend.service;

import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.graphbackend.entities.User;
import org.graphbackend.enums.Role;

import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private JwtService jwtService;

    private static final String SECRET = "my-secret-key-my-secret-key-my-secret-key-my-secret-key";
    private static final long ACCESS_EXPIRATION_MS = 900_000L;
    private static final long REFRESH_EXPIRATION_MS = 604_800_000L;

    @BeforeEach
    void setUp() throws Exception {
        jwtService = new JwtService();

        java.lang.reflect.Field secretField = JwtService.class.getDeclaredField("secretKeyString");
        secretField.setAccessible(true);
        secretField.set(jwtService, SECRET);

        java.lang.reflect.Field accessExpField = JwtService.class.getDeclaredField("accessExpirationMs");
        accessExpField.setAccessible(true);
        accessExpField.set(jwtService, ACCESS_EXPIRATION_MS);

        java.lang.reflect.Field refreshExpField = JwtService.class.getDeclaredField("refreshExpirationMs");
        refreshExpField.setAccessible(true);
        refreshExpField.set(jwtService, REFRESH_EXPIRATION_MS);

        java.lang.reflect.Method initMethod = JwtService.class.getDeclaredMethod("init");
        initMethod.setAccessible(true);
        initMethod.invoke(jwtService);
    }

    private User createTestUser() throws Exception {
        User user = new User();
        user.setId(1);
        user.setEmail("user@example.com");
        user.setRole(Role.EMPLOYEE);

        org.graphbackend.entities.Company company = new org.graphbackend.entities.Company("Test Co");
        company.setId(10);

        java.lang.reflect.Field companyField = User.class.getDeclaredField("company");
        companyField.setAccessible(true);
        companyField.set(user, company);

        return user;
    }

    @Test
    @DisplayName("generateAccessToken: создаёт валидный access-токен с claims")
    void generateAccessToken() throws Exception {
        User user = createTestUser();

        String token = jwtService.generateAccessToken(user);

        assertThat(token).isNotNull();
        assertThat(token).isNotEmpty();

        Claims claims = jwtService.extractAllClaims(token);
        assertThat(claims.getSubject()).isEqualTo("user@example.com");
        assertThat(claims.get("userId", Integer.class)).isEqualTo(1);
        assertThat(claims.get("role", String.class)).isEqualTo("EMPLOYEE");
        assertThat(claims.get("companyId", Integer.class)).isEqualTo(10);
        assertThat(claims.getExpiration()).isAfter(new Date());
    }

    @Test
    @DisplayName("generateRefreshToken: создаёт валидный refresh-токен с claims")
    void generateRefreshToken() throws Exception {
        User user = createTestUser();

        String token = jwtService.generateRefreshToken(user);

        assertThat(token).isNotNull();
        assertThat(token).isNotEmpty();

        Claims claims = jwtService.extractAllClaims(token);
        assertThat(claims.getSubject()).isEqualTo("user@example.com");
        assertThat(claims.get("userId", Integer.class)).isEqualTo(1);
        assertThat(claims.getExpiration()).isAfter(new Date());
    }

    @Test
    @DisplayName("validateToken: валидный токен возвращает true")
    void validateToken_valid() throws Exception {
        User user = createTestUser();
        String token = jwtService.generateAccessToken(user);

        boolean result = jwtService.validateToken(token);

        assertThat(result).isTrue();
    }

    @Test
    @DisplayName("validateToken: невалидный/битый токен возвращает false")
    void validateToken_invalid() {
        boolean result = jwtService.validateToken("invalid.token.string");

        assertThat(result).isFalse();
    }

    @Test
    @DisplayName("validateToken: пустой токен возвращает false")
    void validateToken_empty() {
        boolean result = jwtService.validateToken("");

        assertThat(result).isFalse();
    }

    @Test
    @DisplayName("isTokenExpired: не истёкший токен возвращает false")
    void isTokenExpired_notExpired() throws Exception {
        User user = createTestUser();
        String token = jwtService.generateAccessToken(user);

        boolean result = jwtService.isTokenExpired(token);

        assertThat(result).isFalse();
    }

    @Test
    @DisplayName("extractEmail: извлекает email из токена")
    void extractEmail() throws Exception {
        User user = createTestUser();
        String token = jwtService.generateAccessToken(user);

        String email = jwtService.extractEmail(token);

        assertThat(email).isEqualTo("user@example.com");
    }

    @Test
    @DisplayName("extractUserId: извлекает userId из токена")
    void extractUserId() throws Exception {
        User user = createTestUser();
        String token = jwtService.generateAccessToken(user);

        Integer userId = jwtService.extractUserId(token);

        assertThat(userId).isEqualTo(1);
    }

    @Test
    @DisplayName("extractRole: извлекает роль из токена")
    void extractRole() throws Exception {
        User user = createTestUser();
        String token = jwtService.generateAccessToken(user);

        String role = jwtService.extractRole(token);

        assertThat(role).isEqualTo("EMPLOYEE");
    }

    @Test
    @DisplayName("extractUserIdLenient: ленивое извлечение userId из токена")
    void extractUserIdLenient() throws Exception {
        User user = createTestUser();
        String token = jwtService.generateAccessToken(user);

        Integer userId = jwtService.extractUserIdLenient(token);

        assertThat(userId).isEqualTo(1);
    }

    @Test
    @DisplayName("extractExpiration: извлекает дату истечения токена")
    void extractExpiration() throws Exception {
        User user = createTestUser();
        String token = jwtService.generateAccessToken(user);

        Date expiration = jwtService.extractExpiration(token);

        assertThat(expiration).isAfter(new Date());
    }

    @Test
    @DisplayName("hashToken: одинаковый токен даёт одинаковый хеш, разные — разные хеши")
    void hashToken_consistent() {
        String hash1 = jwtService.hashToken("token-one");
        String hash1Again = jwtService.hashToken("token-one");
        String hash2 = jwtService.hashToken("token-two");

        assertThat(hash1).isNotNull();
        assertThat(hash1).hasSize(64);
        assertThat(hash1).isEqualTo(hash1Again);
        assertThat(hash2).isNotEqualTo(hash1);
    }

    @Test
    @DisplayName("init: secretKey инициализируется после вызова init()")
    void init_secretKeySet() throws Exception {
        java.lang.reflect.Field keyField = JwtService.class.getDeclaredField("secretKey");
        keyField.setAccessible(true);
        javax.crypto.SecretKey key = (javax.crypto.SecretKey) keyField.get(jwtService);

        assertThat(key).isNotNull();
        assertThat(key.getEncoded()).isNotEmpty();
    }
}