package org.graphbackend.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import com.fasterxml.jackson.annotation.JsonProperty;

public record EmployeeCreateRequest(
        @NotNull
        Integer companyId,

        @NotBlank
        String name,

        @NotBlank
        String position,

        @NotBlank
        @Email
        String email,

        @JsonProperty("departmentId")
        Integer departmentId
) {
}
