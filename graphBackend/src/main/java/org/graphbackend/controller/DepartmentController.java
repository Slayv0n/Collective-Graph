package org.graphbackend.controller;

import org.graphbackend.dto.request.DepartmentCreateRequest;
import org.graphbackend.dto.request.DepartmentUpdateRequest;
import org.graphbackend.dto.response.DepartmentDetailResponse;
import org.graphbackend.dto.response.DepartmentListResponse;
import org.graphbackend.dto.response.DepartmentResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.graphbackend.service.DepartmentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@Tag(name = "Отделы", description = "Операции для управления отделами")
@RestController
@RequestMapping("/api/departments")
@Validated
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    @Operation(summary = "Создать отдел", description = "Создаёт новый отдел и возвращает созданный объект")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Отдел успешно создан",
                    content = @Content(schema = @Schema(implementation = DepartmentResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Компания или руководитель не найдены"),
            @ApiResponse(responseCode = "409", description = "Отдел с таким именем уже существует в компании")
    })
    @PostMapping("/create")
    public ResponseEntity<DepartmentResponse> create(@Valid @RequestBody DepartmentCreateRequest dto) {
        DepartmentResponse created = departmentService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Получить отдел по ID", description = "Возвращает данные отдела со списком его сотрудников")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Отдел найден",
                    content = @Content(schema = @Schema(implementation = DepartmentDetailResponse.class))),
            @ApiResponse(responseCode = "404", description = "Отдел не найден")
    })
    @GetMapping("/get/{id}")
    public ResponseEntity<DepartmentDetailResponse> get(
            @Parameter(description = "Идентификатор отдела", required = true, example = "1")
            @PathVariable("id") Integer id) {
        return ResponseEntity.ok(departmentService.getById(id));
    }

    @Operation(summary = "Получить отделы по ID компании", description = "Возвращает данные отделов со списком его сотрудников")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Отдел найден",
                    content = @Content(schema = @Schema(implementation = DepartmentDetailResponse.class))),
            @ApiResponse(responseCode = "404", description = "Отдел не найден")
    })
    @GetMapping("/get/company/{id}")
    public ResponseEntity<List<DepartmentListResponse>> getByCompanyId(
            @Parameter(description = "Идентификатор компании", required = true, example = "1")
            @PathVariable("id") Integer id) {
        return ResponseEntity.ok(departmentService.getByCompanyId(id));
    }

    @Operation(summary = "Обновить отдел", description = "Обновляет данные отдела по его идентификатору (все поля обязательны)")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Отдел успешно обновлён",
                    content = @Content(schema = @Schema(implementation = DepartmentResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Отдел, компания или руководитель не найдены"),
            @ApiResponse(responseCode = "409", description = "Отдел с таким именем уже существует в компании")
    })
    @PutMapping("/update/{id}")
    public ResponseEntity<DepartmentResponse> update(
            @Parameter(description = "Идентификатор отдела", required = true, example = "1")
            @PathVariable("id") Integer id,
            @Valid @RequestBody DepartmentUpdateRequest dto) {
        return ResponseEntity.ok(departmentService.update(id, dto));
    }

    @Operation(summary = "Удалить отдел", description = "Удаляет отдел по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Отдел успешно удалён"),
            @ApiResponse(responseCode = "404", description = "Отдел не найден")
    })
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> delete(
            @Parameter(description = "Идентификатор отдела", required = true, example = "1")
            @PathVariable("id") Integer id) {
        departmentService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Привязать сотрудника к отделу", description = "Привязывает сотрудника к отделу. Если сотрудник был привязан к другому отделу, он отвязывается от прошлого. Пользователь и отдел должны принадлежать одной компании")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Сотрудник привязан к отделу",
                    content = @Content(schema = @Schema(implementation = DepartmentDetailResponse.class))),
            @ApiResponse(responseCode = "404", description = "Пользователь или отдел не найдены"),
            @ApiResponse(responseCode = "409", description = "Пользователь и отдел принадлежат разным компаниям")
    })
    @PutMapping("/{departmentId}/bind-user/{userId}")
    public ResponseEntity<DepartmentDetailResponse> bindUser(
            @Parameter(description = "Идентификатор отдела", required = true, example = "1")
            @PathVariable("departmentId") Integer departmentId,
            @Parameter(description = "Идентификатор пользователя", required = true, example = "5")
            @PathVariable("userId") Integer userId) {
        return ResponseEntity.ok(departmentService.bindUser(departmentId, userId));
    }
}