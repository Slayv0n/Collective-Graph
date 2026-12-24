package org.graphbackend.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;
import org.graphbackend.enums.ProjectStatus;

public record ProjectStatusUpdateRequest(
        @JsonProperty("status")
        @NotNull(message = "Status is required")
        ProjectStatus status
) {
}
