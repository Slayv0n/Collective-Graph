package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import org.graphbackend.enums.Role;

@Builder
public record EmployeeCreateRequest(
        @NotBlank
        String name,

        @NotNull
        Integer companyId,

        @NotBlank
        String departmentName,

        String position,

        @NotBlank
        @Email
        String email,

        @NotBlank
        String password
) {
}