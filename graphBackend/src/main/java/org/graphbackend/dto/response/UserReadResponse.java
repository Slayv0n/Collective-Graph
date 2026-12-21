package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record UserReadResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("email")
        String email,

        @JsonProperty("department")
        String department,

        @JsonProperty("departmentId")
        Integer departmentId,

        @JsonProperty("skills")
        List<String> skills,

        @JsonProperty("skillIds")
        List<Integer> skillIds,

        @JsonProperty("role")
        String role,

        @JsonProperty("position")
        String position
) {
}