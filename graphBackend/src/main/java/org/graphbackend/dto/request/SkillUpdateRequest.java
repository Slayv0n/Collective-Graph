package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;

public record SkillUpdateRequest(
        @JsonProperty("name")
        String name,

        @JsonProperty("companyId")
        Integer companyId
) {
}