package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.graphbackend.enums.Role;

public record ProjectMemberRequest(
        @JsonProperty("userId")
        Integer userId,

        @JsonProperty("role")
        Role role,

        @JsonProperty("isMandatory")
        Boolean isMandatory
) {}