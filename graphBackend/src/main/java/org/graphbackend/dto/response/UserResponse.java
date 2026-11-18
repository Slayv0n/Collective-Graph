package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record UserResponse(
        @JsonProperty("id")
        Integer id,

        @JsonProperty("name")
        String name,

        @JsonProperty("company")
        Object company,

        @JsonProperty("companyId")
        Integer companyId,

        @JsonProperty("companyName")
        String companyName,

        @JsonProperty("email")
        String email
) {
}