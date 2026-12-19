package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record CreateUserResponse (
    @JsonProperty("id")
    Integer id,

    @JsonProperty("name")
    String name,

    @JsonProperty("company")
    Object company,

    @JsonProperty("companyId")
    Integer companyId,

    @JsonProperty("companyName")
    String companyName,

    @JsonProperty("email")
    String email,

    @JsonProperty("access_token")
    String accessToken,

    @JsonProperty("refresh_token")
    String refreshToken
) {}
