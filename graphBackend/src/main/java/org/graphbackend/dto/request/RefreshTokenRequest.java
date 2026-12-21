package org.graphbackend.dto.request;

import jakarta.validation.constraints.NotBlank;

public record RefreshTokenRequest(
        @NotBlank(message = "Refresh токен обязателен")
        String refreshToken
) {
}