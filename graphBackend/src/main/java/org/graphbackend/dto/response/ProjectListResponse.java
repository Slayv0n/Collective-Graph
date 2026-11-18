package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.graphbackend.enums.ProjectStatus;
import java.time.LocalDate;
import java.util.List;

public record ProjectListResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("status")
        ProjectStatus status,

        @JsonProperty("leadName")
        String leadName,

        @JsonProperty("startDate")
        LocalDate startDate,

        @JsonProperty("endDate")
        LocalDate endDate,

        @JsonProperty("membersCount")
        Integer membersCount,

        @JsonProperty("members")
        List<ProjectMemberResponse> members,

        @JsonProperty("requiredSkills")
        List<ProjectRequiredSkillResponse> requiredSkills,

        @JsonProperty("isSuccessful")
        Boolean isSuccessful
) {}