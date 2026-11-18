package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import org.graphbackend.enums.Role;

public record UserCreateRequest(
        @NotBlank
        @JsonAlias({"companyName", "company_name", "nameCompany"})
        @JsonProperty("company")
        String company,

        @NotBlank
        @JsonAlias({"firstName", "first_name"})
        @JsonProperty("name")
        String name,

        @NotBlank
        @Email
        @JsonProperty("email")
        String email,

        @NotBlank
        @JsonProperty("password")
        String password,

        @NotNull
        @JsonProperty("role")
        Role role
) {
}