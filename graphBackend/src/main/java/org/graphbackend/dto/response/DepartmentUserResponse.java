package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record DepartmentUserResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("position")
        String position
) {
}