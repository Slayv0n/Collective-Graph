package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.graphbackend.enums.ProjectStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ProjectApprovedResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("leadId")
        Integer leadId,

        @JsonProperty("leadName")
        String leadName,

        @JsonProperty("teamSize")
        Integer teamSize,

        @JsonProperty("teamGrade")
        BigDecimal teamGrade,

        @JsonProperty("startDate")
        LocalDate startDate,

        @JsonProperty("endDate")
        LocalDate endDate,

        @JsonProperty("status")
        ProjectStatus status,

        @JsonProperty("members")
        List<ProjectMemberInfo> members
) {
}