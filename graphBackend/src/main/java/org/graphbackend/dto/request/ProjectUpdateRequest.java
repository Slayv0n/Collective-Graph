package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import org.graphbackend.enums.ProjectStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ProjectUpdateRequest(
        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("leadId")
        Integer leadId,

        @NotBlank
        @JsonProperty("name")
        String name,

        @JsonProperty("status")
        ProjectStatus status,

        @JsonProperty("startDate")
        LocalDate startDate,

        @JsonProperty("endDate")
        LocalDate endDate,

        @JsonProperty("members")
        List<ProjectMemberRequest> members
) {
}