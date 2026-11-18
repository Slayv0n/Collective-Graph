package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record DepartmentUpdateRequest(
        @NotBlank
        @JsonProperty("name")
        String name,

        @NotNull
        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("headId")
        Integer headId
) {
}