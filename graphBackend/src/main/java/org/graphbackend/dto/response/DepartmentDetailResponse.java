package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record DepartmentDetailResponse(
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

        @JsonProperty("employers")
        List<DepartmentUserResponse> employers
) {
}