package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;

public record ProjectRequiredSkillRequest(
        @JsonProperty("skillId")
        Integer skillId,

        @JsonProperty("minLevel")
        Integer minLevel
) {}