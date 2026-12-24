package org.graphbackend.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.graphbackend.dto.response.GraphSnapshotResponse;
import org.graphbackend.service.GraphSnapshotService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Граф", description = "Агрегированные данные для визуализации графа")
@RestController
@RequestMapping("/api/graph")
@RequiredArgsConstructor
public class GraphController {

    private final GraphSnapshotService graphSnapshotService;

    @Operation(summary = "Получить снимок данных графа компании",
            description = "Один запрос вместо серии запросов пользователей, отделов, проектов, навыков и аккаунтов")
    @GetMapping("/snapshot")
    public GraphSnapshotResponse snapshot(
            @Parameter(description = "Идентификатор компании", example = "1")
            @RequestParam(defaultValue = "1") Integer companyId
    ) {
        return graphSnapshotService.getSnapshot(companyId);
    }
}
