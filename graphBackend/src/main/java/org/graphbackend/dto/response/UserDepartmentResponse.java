package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record UserDepartmentResponse (
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("email")
        String email,

        @JsonProperty("position")
        String position
) { }
