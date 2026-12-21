package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record DepartmentListResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("headName")
        String headName,

        @JsonProperty("headId")
        Integer headId,

        @JsonProperty("employeeCount")
        Integer employeeCount,

        @JsonProperty("grade")
        Double grade,

        @JsonProperty("employers")
        List<UserDepartmentResponse> employers
) {
}