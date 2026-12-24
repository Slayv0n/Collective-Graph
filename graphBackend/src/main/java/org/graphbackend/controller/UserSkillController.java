package org.graphbackend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.graphbackend.dto.request.UserSkillLevelRequest;
import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.service.UserSkillService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Навыки сотрудников", description = "Назначение навыков и изменение уровня владения")
@RestController
@RequestMapping("/api/users/{userId}/skills")
@RequiredArgsConstructor
public class UserSkillController {

    private final UserSkillService userSkillService;

    @Operation(summary = "Назначить навык сотруднику или изменить уровень",
            description = "Создаёт связь сотрудник–навык либо обновляет уровень существующей связи (1–5)")
    @PutMapping("/{skillId}")
    public SkillAccountResponse assignSkill(
            @Parameter(description = "Идентификатор сотрудника") @PathVariable Integer userId,
            @Parameter(description = "Идентификатор навыка") @PathVariable Integer skillId,
            @Valid @RequestBody UserSkillLevelRequest request
    ) {
        return userSkillService.assignSkill(userId, skillId, request.level());
    }

    @Operation(summary = "Убрать навык у сотрудника")
    @DeleteMapping("/{skillId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unassignSkill(
            @Parameter(description = "Идентификатор сотрудника") @PathVariable Integer userId,
            @Parameter(description = "Идентификатор навыка") @PathVariable Integer skillId
    ) {
        userSkillService.unassignSkill(userId, skillId);
    }
}
