package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record DepartmentListResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("headName")
        String headName,

        @JsonProperty("employeeCount")
        Long employeeCount
) {
}