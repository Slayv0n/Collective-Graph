package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record ProjectRequiredSkillResponse(
        @JsonProperty("skillId")
        Integer skillId,

        @JsonProperty("minLevel")
        Integer minLevel
) {}