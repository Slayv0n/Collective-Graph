package org.graphbackend.controller;

import org.graphbackend.dto.request.SkillCreateRequest;
import org.graphbackend.dto.request.SkillUpdateRequest;
import org.graphbackend.dto.response.SkillResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.graphbackend.service.SkillService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@Tag(name = "Навыки", description = "Операции для управления навыками")
@RestController
@RequestMapping("/api/skills")
@Validated
public class SkillController {

    private final SkillService skillService;

    public SkillController(SkillService skillService) {
        this.skillService = skillService;
    }

    @Operation(summary = "Создать навык", description = "Создаёт новый навык и возвращает созданный объект")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Навык успешно создан",
                    content = @Content(schema = @Schema(implementation = SkillResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Компания не найдена"),
            @ApiResponse(responseCode = "409", description = "Навык с таким именем уже существует")
    })
    @PostMapping("/create")
    public ResponseEntity<SkillResponse> create(@Valid @RequestBody SkillCreateRequest dto) {
        SkillResponse created = skillService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Получить навык по ID", description = "Возвращает данные навыка по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Навык найден",
                    content = @Content(schema = @Schema(implementation = SkillResponse.class))),
            @ApiResponse(responseCode = "404", description = "Навык не найден")
    })
    @GetMapping("/get/{id}")
    public ResponseEntity<SkillResponse> get(
            @Parameter(description = "Идентификатор навыка", required = true, example = "1")
            @PathVariable("id") Integer id) {
        return ResponseEntity.ok(skillService.getById(id));
    }

    @Operation(summary = "Получить все навыки", description = "Возвращает список всех навыков")
    @ApiResponse(responseCode = "200", description = "Список навыков",
            content = @Content(array = @ArraySchema(schema = @Schema(implementation = SkillResponse.class))))
    @GetMapping("/get/all")
    public ResponseEntity<List<SkillResponse>> getAll() {
        return ResponseEntity.ok(skillService.getAll());
    }

    @Operation(summary = "Обновить навык", description = "Обновляет данные навыка по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Навык успешно обновлён",
                    content = @Content(schema = @Schema(implementation = SkillResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Навык или компания не найдены"),
            @ApiResponse(responseCode = "409", description = "Навык с таким именем уже существует")
    })
    @PutMapping("/update/{id}")
    public ResponseEntity<SkillResponse> update(
            @Parameter(description = "Идентификатор навыка", required = true, example = "1")
            @PathVariable("id") Integer id,
            @Valid @RequestBody SkillUpdateRequest dto) {
        return ResponseEntity.ok(skillService.update(id, dto));
    }

    @Operation(summary = "Удалить навык", description = "Удаляет навык по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Навык успешно удалён"),
            @ApiResponse(responseCode = "404", description = "Навык не найден")
    })
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> delete(
            @Parameter(description = "Идентификатор навыка", required = true, example = "1")
            @PathVariable("id") Integer id) {
        skillService.delete(id);
        return ResponseEntity.noContent().build();
    }
}