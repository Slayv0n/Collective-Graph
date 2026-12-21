package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record DepartmentCreateRequest(
        @NotBlank
        @JsonProperty("name")
        String name,

        @NotNull
        @JsonProperty("companyId")
        Integer companyId,

        @NotNull
        @JsonProperty("headId")
        Integer headId,

        @JsonProperty("employersIds")
        List<Integer> employersIds
) {
}