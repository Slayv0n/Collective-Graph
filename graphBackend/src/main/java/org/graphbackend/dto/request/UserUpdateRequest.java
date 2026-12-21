package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;

public record UserUpdateRequest(
        @JsonAlias({"firstName", "first_name"})
        @JsonProperty("name")
        String name,

        @Email
        @JsonProperty("email")
        String email,

        @JsonProperty("password")
        String password
) {
}