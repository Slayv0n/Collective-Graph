package org.graphbackend.controller;

import org.graphbackend.dto.request.ProjectCreateRequest;
import org.graphbackend.dto.request.ProjectDatesUpdateRequest;
import org.graphbackend.dto.request.ProjectStatusUpdateRequest;
import org.graphbackend.dto.request.ProjectUpdateRequest;
import org.graphbackend.dto.response.ProjectApprovedListResponse;
import org.graphbackend.dto.response.ProjectApprovedResponse;
import org.graphbackend.dto.response.ProjectCreationResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.graphbackend.service.ProjectService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@Tag(name = "Проекты", description = "Операции для управления проектами")
@RestController
@RequestMapping("/api/projects")
@Validated
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @Operation(summary = "Создать проект", description = "Создаёт запрос проекта, случайно формирует команду в заданном диапазоне размера с указанными членами и навыками, генерирует оценку команды 0–10")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Запрос проекта успешно создан",
                    content = @Content(schema = @Schema(implementation = ProjectCreationResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Компания, лидер или пользователь не найдены")
    })
    @PostMapping("/create")
    public ResponseEntity<ProjectCreationResponse> create(@Valid @RequestBody ProjectCreateRequest dto) {
        ProjectCreationResponse created = projectService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Подтвердить проект", description = "Создаёт утверждённый проект (ProjectApproved) на основе заявки project_request")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Проект утверждён",
                    content = @Content(schema = @Schema(implementation = ProjectApprovedResponse.class))),
            @ApiResponse(responseCode = "404", description = "Запрос проекта не найден")
    })
    @PostMapping("/confirm/{projectRequestId}")
    public ResponseEntity<ProjectApprovedResponse> confirm(
            @Parameter(description = "Идентификатор запроса проекта", required = true, example = "1")
            @PathVariable("projectRequestId") Integer projectRequestId) {
        ProjectApprovedResponse confirmed = projectService.confirm(projectRequestId);
        return ResponseEntity.status(HttpStatus.CREATED).body(confirmed);
    }

    @Operation(summary = "Изменить статус проекта", description = "Устанавливает один из статусов: PLANNED, ACTIVE, COMPLETED, CANCELLED, NOT_ACTIVE")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Статус проекта обновлён",
                    content = @Content(schema = @Schema(implementation = ProjectApprovedResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректный статус"),
            @ApiResponse(responseCode = "404", description = "Проект не найден")
    })
    @PatchMapping("/{id}/status")
    public ResponseEntity<ProjectApprovedResponse> updateStatus(
            @Parameter(description = "Идентификатор проекта", required = true, example = "1")
            @PathVariable("id") Integer id,
            @Valid @RequestBody ProjectStatusUpdateRequest dto) {
        return ResponseEntity.ok(projectService.updateStatus(id, dto.status()));
    }

    @Operation(summary = "Изменить даты проекта", description = "Устанавливает или очищает даты начала и окончания проекта")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Даты проекта обновлены",
                    content = @Content(schema = @Schema(implementation = ProjectApprovedResponse.class))),
            @ApiResponse(responseCode = "400", description = "Дата окончания раньше даты начала"),
            @ApiResponse(responseCode = "404", description = "Проект не найден")
    })
    @PatchMapping("/{id}/dates")
    public ResponseEntity<ProjectApprovedResponse> updateDates(
            @Parameter(description = "Идентификатор проекта", required = true, example = "1")
            @PathVariable("id") Integer id,
            @Valid @RequestBody ProjectDatesUpdateRequest dto) {
        return ResponseEntity.ok(projectService.updateDates(id, dto.startDate(), dto.endDate()));
    }

    @Operation(summary = "Получить утверждённый проект по ID", description = "Возвращает данные утверждённого проекта по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Проект найден",
                    content = @Content(schema = @Schema(implementation = ProjectApprovedResponse.class))),
            @ApiResponse(responseCode = "404", description = "Проект не найден")
    })
    @GetMapping("/get/{id}")
    public ResponseEntity<ProjectApprovedResponse> get(
            @Parameter(description = "Идентификатор проекта", required = true, example = "1")
            @PathVariable("id") Integer id) {
        return ResponseEntity.ok(projectService.getProjectById(id));
    }

    @Operation(summary = "Получить все утверждённые проекты", description = "Возвращает список всех утверждённых проектов")
    @ApiResponse(responseCode = "200", description = "Список проектов",
            content = @Content(array = @ArraySchema(schema = @Schema(implementation = ProjectApprovedListResponse.class))))
    @GetMapping("/get/all")
    public ResponseEntity<List<ProjectApprovedListResponse>> getAll() {
        return ResponseEntity.ok(projectService.getAllProjects());
    }

    @Operation(summary = "Обновить утверждённый проект", description = "Обновляет данные утверждённого проекта по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Проект успешно обновлён",
                    content = @Content(schema = @Schema(implementation = ProjectApprovedResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Проект, компания или лидер не найдены")
    })
    @PutMapping("/update/{id}")
    public ResponseEntity<ProjectApprovedResponse> update(
            @Parameter(description = "Идентификатор проекта", required = true, example = "1")
            @PathVariable("id") Integer id,
            @Valid @RequestBody ProjectUpdateRequest dto) {
        return ResponseEntity.ok(projectService.updateProject(id, dto));
    }

    @Operation(summary = "Удалить утверждённый проект", description = "Удаляет утверждённый проект по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Проект успешно удалён"),
            @ApiResponse(responseCode = "404", description = "Проект не найден")
    })
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> delete(
            @Parameter(description = "Идентификатор проекта", required = true, example = "1")
            @PathVariable("id") Integer id) {
        projectService.deleteProject(id);
        return ResponseEntity.noContent().build();
    }
}
