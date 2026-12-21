package org.graphbackend.controller;

import org.graphbackend.dto.request.LoginRequest;
import org.graphbackend.dto.request.LogoutRequest;
import org.graphbackend.dto.request.RefreshTokenRequest;
import org.graphbackend.dto.response.AuthResponse;
import org.graphbackend.dto.response.LogoutResponse;
import org.graphbackend.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@Tag(name = "Авторизация", description = "Вход, обновление и выход (JWT access/refresh токены)")
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @Operation(summary = "Вход в систему", description = "Принимает email и пароль, проверяет учётные данные и выдаёт пару JWT-токенов (access + refresh). Refresh-токен сохраняется в БД как сессия пользователя (хеш токена + userId).")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Успешный вход",
                    content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "401", description = "Неверный email или пароль")
    })
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request,
                                              HttpServletRequest httpRequest) {
        AuthResponse response = authService.login(request, httpRequest);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Обновление токенов", description = "Принимает действующий refresh-токен, проверяет сессию в БД и выдаёт новую пару access + refresh токенов (ротация). Старая сессия удаляется, создаётся новая.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Токены обновлены",
                    content = @Content(schema = @Schema(implementation = AuthResponse.class))),
            @ApiResponse(responseCode = "401", description = "Недействительный или истёкший refresh-токен")
    })
    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        AuthResponse response = authService.refresh(request.refreshToken());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Выход из системы", description = "Принимает refresh-токен, удаляет сессию пользователя из БД (по хешу токена + userId).")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Сессия удалена, выход выполнен"),
            @ApiResponse(responseCode = "400", description = "Невозможно обработать токен")
    })
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public ResponseEntity<Void> logout(@Valid @RequestBody LogoutRequest request) {
        authService.logout(request.refreshToken());
        return ResponseEntity.noContent().build();
    }
}
