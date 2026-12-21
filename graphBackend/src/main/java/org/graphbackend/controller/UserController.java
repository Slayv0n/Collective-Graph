package org.graphbackend.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.graphbackend.dto.request.EmployeeCreateListRequest;
import org.graphbackend.dto.request.EmployeeCreateRequest;
import org.graphbackend.dto.request.UserCreateRequest;
import org.graphbackend.dto.request.UserUpdateRequest;
import org.graphbackend.dto.response.CreateUserResponse;
import org.graphbackend.dto.response.UserAccountResponse;
import org.graphbackend.dto.response.UserReadResponse;
import org.graphbackend.dto.response.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.graphbackend.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@Tag(name = "Пользователи", description = "Операции для управления пользователями")
@RestController
@RequestMapping("/api/users")
@Validated
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "Создать пользователя", description = "Создаёт нового пользователя и возвращает созданный объект")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Пользователь успешно создан",
                    content = @Content(schema = @Schema(implementation = CreateUserResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса")
    })
    @PostMapping("/create")
    public ResponseEntity<CreateUserResponse> create(@Valid @RequestBody UserCreateRequest request, HttpServletRequest httpRequest) {
        CreateUserResponse created = userService.create(request, httpRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Operation(summary = "Создать сотрудника", description = "Создаёт нового сотрудника с указанием имени, компании, отдела, должности, почты и пароля")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Сотрудник успешно создан",
                    content = @Content(schema = @Schema(implementation = UserResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Компания или отдел не найдены"),
            @ApiResponse(responseCode = "409", description = "Email уже занят")
    })
    @PostMapping("/create-employee")
    public ResponseEntity<Void> createEmployee(@Valid @RequestBody EmployeeCreateListRequest request) {
        userService.createEmployee(request);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Получить пользователя по ID", description = "Возвращает данные пользователя по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Пользователь найден",
                    content = @Content(schema = @Schema(implementation = UserReadResponse.class))),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден")
    })
    @GetMapping("/get/{id}")
    public ResponseEntity<UserReadResponse> get(
            @Parameter(description = "Идентификатор пользователя", required = true, example = "1")
            @PathVariable("id") Integer id) {
        return ResponseEntity.ok(userService.getById(id));
    }

    @Operation(summary = "Получить аккаунт пользователя по ID", description = "Возвращает данные аккаунта пользователя (данные, навыки и проекты) по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Аккаунт пользователя найден",
                    content = @Content(schema = @Schema(implementation = UserAccountResponse.class))),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден")
    })
    @GetMapping("/account/{id}")
    public ResponseEntity<UserAccountResponse> getAccount(
            @Parameter(description = "Идентификатор пользователя", required = true, example = "1")
            @PathVariable("id") Integer id) {
        return ResponseEntity.ok(userService.getAccountById(id));
    }

    @Operation(summary = "Получить всех пользователей компании", description = "Возвращает список всех пользователей")
    @ApiResponse(responseCode = "200", description = "Список пользователей",
            content = @Content(array = @ArraySchema(schema = @Schema(implementation = UserReadResponse.class))))
    @GetMapping("/get/company/{companyId}")
    public ResponseEntity<List<UserReadResponse>> getByCompanyId(
            @Parameter(description = "Идентификатор компании", required = true, example = "1")
            @PathVariable("companyId") Integer companyId
    ) {
        return ResponseEntity.ok(userService.getByCompanyId(companyId));
    }
    
    @Operation(summary = "Получить всех пользователей", description = "Возвращает список всех пользователей")
    @ApiResponse(responseCode = "200", description = "Список пользователей",
            content = @Content(array = @ArraySchema(schema = @Schema(implementation = UserReadResponse.class))))
    @GetMapping("/get/all")
    public ResponseEntity<List<UserReadResponse>> getAll() {
        return ResponseEntity.ok(userService.getAll());
    }

    @Operation(summary = "Обновить пользователя", description = "Обновляет данные пользователя по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Пользователь успешно обновлён",
                    content = @Content(schema = @Schema(implementation = UserResponse.class))),
            @ApiResponse(responseCode = "400", description = "Некорректные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден")
    })
    @PutMapping("/update/{id}")
    public ResponseEntity<UserResponse> update(
            @Parameter(description = "Идентификатор пользователя", required = true, example = "1")
            @PathVariable("id") Integer id,
            @Valid @RequestBody UserUpdateRequest dto) {
        return ResponseEntity.ok(userService.update(id, dto));
    }

    @Operation(summary = "Удалить пользователя", description = "Удаляет пользователя по его идентификатору")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Пользователь успешно удалён"),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден")
    })
    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> delete(
            @Parameter(description = "Идентификатор пользователя", required = true, example = "1")
            @PathVariable("id") Integer id) {
        userService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
