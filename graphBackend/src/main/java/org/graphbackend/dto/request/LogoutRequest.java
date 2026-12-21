package org.graphbackend.dto.request;

import jakarta.validation.constraints.NotBlank;

public record LogoutRequest(
        @NotBlank(message = "Refresh токен обязателен")
        String refreshToken
) {
}