package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.graphbackend.enums.ProjectStatus;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ProjectApprovedListResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("name")
        String name,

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
        ProjectStatus status
) {
}
