package org.graphbackend.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

public record SkillAccountResponse(
    @JsonProperty("id")
    Integer id,

    @JsonProperty("name")
    String name,

    @JsonProperty("grade")
    Integer grade
) { }
