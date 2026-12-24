package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record GraphSnapshotResponse(
        @JsonProperty("users")
        List<GraphUserResponse> users,

        @JsonProperty("departments")
        List<DepartmentListResponse> departments,

        @JsonProperty("projects")
        List<ProjectApprovedResponse> projects,

        @JsonProperty("skills")
        List<SkillResponse> skills
) {
}
