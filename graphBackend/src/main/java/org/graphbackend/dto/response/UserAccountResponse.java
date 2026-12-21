package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record UserAccountResponse(
    @JsonProperty("id")
    Integer id,

    @JsonProperty("name")
    String name,

    @JsonProperty("email")
    String email,

    @JsonProperty("avatar")
    String avatarUrl,

    @JsonProperty("department")
    String department,

    @JsonProperty("position")
    String position,

    @JsonProperty("skills")
    List<SkillAccountResponse> skills,

    @JsonProperty("projects")
    List<ProjectAccountResponse> projects
) { }
