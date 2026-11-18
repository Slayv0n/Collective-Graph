package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record ProjectMemberInfo(
        @JsonProperty("userId")
        Integer userId,

        @JsonProperty("name")
        String name
) {
}