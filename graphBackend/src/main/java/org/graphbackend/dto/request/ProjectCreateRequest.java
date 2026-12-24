package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.graphbackend.enums.ProjectStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ProjectCreateRequest(
        @NotNull
        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("leadId")
        Integer leadId,

        @NotBlank
        @JsonProperty("name")
        String name,

        @JsonProperty("teamSizeMin")
        @Min(0)
        @Max(99)
        Integer teamSizeMin,

        @JsonProperty("teamSizeMax")
        @Min(0)
        @Max(99)
        Integer teamSizeMax,

        @JsonProperty("newConnectionsPct")
        Integer newConnectionsPct,

        @JsonProperty("members")
        @JsonSetter(nulls = Nulls.AS_EMPTY)
        List<ProjectMemberRequest> members,

        @JsonProperty("requiredSkills")
        @JsonSetter(nulls = Nulls.AS_EMPTY)
        List<ProjectRequiredSkillRequest> requiredSkills
) {}
