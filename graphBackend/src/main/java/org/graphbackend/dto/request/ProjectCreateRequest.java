package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.annotation.Nulls;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
        Integer teamSizeMin,

        @JsonProperty("teamSizeMax")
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