package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record EmployeeCreateListRequest (
    @JsonProperty("employers")
    List<EmployeeCreateRequest> employers
) {}
