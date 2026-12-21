package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.graphbackend.enums.ProjectStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ProjectReadResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("leadId")
        Integer leadId,

        @JsonProperty("name")
        String name,

        @JsonProperty("status")
        ProjectStatus status,

        @JsonProperty("teamSizeMin")
        Integer teamSizeMin,

        @JsonProperty("teamSizeMax")
        Integer teamSizeMax,

        @JsonProperty("newConnectionsPct")
        Integer newConnectionsPct,

        @JsonProperty("teamGrade")
        BigDecimal teamGrade,

        @JsonProperty("startDate")
        LocalDate startDate,

        @JsonProperty("endDate")
        LocalDate endDate,

        @JsonProperty("createdAt")
        LocalDateTime createdAt,

        @JsonProperty("updatedAt")
        LocalDateTime updatedAt,

        @JsonProperty("members")
        List<ProjectMemberResponse> members,

        @JsonProperty("requiredSkills")
        List<ProjectRequiredSkillResponse> requiredSkills
) {
}