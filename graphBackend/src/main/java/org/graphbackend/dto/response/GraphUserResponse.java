package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record GraphUserResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("email")
        String email,

        @JsonProperty("avatar")
        String avatar,

        @JsonProperty("department")
        String department,

        @JsonProperty("departmentId")
        Integer departmentId,

        @JsonProperty("position")
        String position,

        @JsonProperty("role")
        String role,

        @JsonProperty("skills")
        List<SkillAccountResponse> skills,

        @JsonProperty("projects")
        List<ProjectAccountResponse> projects
) {
}
