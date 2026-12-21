package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.util.List;

public record ProjectCreationResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("teamGrade")
        BigDecimal teamGrade,

        @JsonProperty("leadId")
        Integer leadId,

        @JsonProperty("leadName")
        String leadName,

        @JsonProperty("members")
        List<ProjectMemberInfo> members
) {
}