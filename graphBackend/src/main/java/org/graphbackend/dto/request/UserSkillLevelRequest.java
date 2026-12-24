package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record UserSkillLevelRequest(
        @NotNull
        @Min(1)
        @Max(5)
        @JsonProperty("level")
        Integer level
) {
}
