package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;

public record ProjectAccountResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("leadName")
        String leadName,

        @JsonProperty("teamQuantity")
        Integer teamQuantity,

        @JsonProperty("teamGrade")
        Double teamGrade,

        @JsonProperty("startDate")
        LocalDate startDate,

        @JsonProperty("endDate")
        LocalDate endDate
) { }
