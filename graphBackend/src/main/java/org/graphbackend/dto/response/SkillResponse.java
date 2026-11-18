package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record SkillResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("companyId")
        Integer companyId
) {
}