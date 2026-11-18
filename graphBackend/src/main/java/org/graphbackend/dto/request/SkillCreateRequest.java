package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;

public record SkillCreateRequest(
        @NotBlank
        @JsonProperty("name")
        String name,

        @JsonProperty("companyId")
        Integer companyId
) {
}