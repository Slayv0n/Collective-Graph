package org.graphbackend.service;

import lombok.RequiredArgsConstructor;
import org.graphbackend.dto.request.LoginRequest;
import org.graphbackend.dto.response.AuthResponse;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSession;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSessionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDateTime;

@RequiredArgsConstructor
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserSessionRepository userSessionRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public AuthResponse login(LoginRequest request, HttpServletRequest httpRequest) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Неверный email или пароль"));

        if (!passwordEncoder.matches(request.password(), user.getHashPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Неверный email или пароль");
        }

        String deviceInfo = httpRequest.getHeader("User-Agent");
        String ipAddress = httpRequest.getRemoteAddr();

        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        String refreshTokenHash = jwtService.hashToken(refreshToken);

        userSessionRepository.save(new UserSession(
                user.getId(),
                refreshTokenHash,
                deviceInfo,
                ipAddress,
                LocalDateTime.now()
        ));

        return toAuthResponse(accessToken, refreshToken);
    }

    @Transactional
    public AuthResponse refresh(String refreshToken) {
        if (!jwtService.validateToken(refreshToken)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Недействительный или истёкший refresh-токен");
        }

        Integer userId = jwtService.extractUserId(refreshToken);
        String tokenHash = jwtService.hashToken(refreshToken);

        UserSession session = userSessionRepository.findByUserIdAndTokenHash(userId, tokenHash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Сессия не найдена или уже отозвана"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Пользователь не найден"));

        userSessionRepository.deleteByUserIdAndTokenHash(userId, tokenHash);

        String newAccessToken = jwtService.generateAccessToken(user);
        String newRefreshToken = jwtService.generateRefreshToken(user);

        String newTokenHash = jwtService.hashToken(newRefreshToken);

        userSessionRepository.save(new UserSession(
                user.getId(),
                newTokenHash,
                session.getDeviceInfo(),
                session.getIpAddress(),
                LocalDateTime.now()
        ));

        return toAuthResponse(newAccessToken, newRefreshToken);
    }

    @Transactional
    public void logout(String refreshToken) {
        String tokenHash = jwtService.hashToken(refreshToken);

        Integer userId;
        try {
            userId = jwtService.extractUserId(refreshToken);
        } catch (Exception e) {
            try {
                userId = jwtService.extractUserIdLenient(refreshToken);
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Невозможно обработать токен");
            }
        }

        userSessionRepository.deleteByUserIdAndTokenHash(userId, tokenHash);
    }

    private AuthResponse toAuthResponse(String accessToken, String refreshToken) {
        return new AuthResponse(
                accessToken,
                refreshToken
        );
    }
}
