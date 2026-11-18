package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record ProjectMemberResponse(
        @JsonProperty("userId")
        Integer userId,

        @JsonProperty("role")
        String role,

        @JsonProperty("isMandatory")
        Boolean isMandatory
) {}