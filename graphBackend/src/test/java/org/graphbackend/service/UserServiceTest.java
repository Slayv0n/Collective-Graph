package org.graphbackend.service;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.graphbackend.dto.request.UserCreateRequest;
import org.graphbackend.dto.request.UserUpdateRequest;
import org.graphbackend.dto.request.LoginRequest;
import org.graphbackend.dto.response.AuthResponse;
import org.graphbackend.dto.response.CreateUserResponse;
import org.graphbackend.dto.response.UserAccountResponse;
import org.graphbackend.dto.response.UserReadResponse;
import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.dto.response.ProjectAccountResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.User;
import org.graphbackend.enums.Role;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private UserSkillRepository userSkillRepository;

    @Mock
    private AuthService authService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private SkillService skillService;

    @Mock
    private ProjectService projectService;

    @Mock
    private HttpServletRequest httpRequest;

    @InjectMocks
    private UserService userService;

    private UserCreateRequest validRequest;
    private User testUser;
    private Company testCompany;
    private AuthResponse testAuthResponse;

    @BeforeEach
    void setUp() {
        validRequest = new UserCreateRequest(
                "Test Company",
                "John Doe",
                "john@example.com",
                "password123",
                Role.EMPLOYEE
        );

        testCompany = new Company("Test Company");
        testCompany.setId(1);

        testUser = new User(testCompany, "John Doe", "john@example.com", "hashedPassword");
        testUser.setId(1);
        testUser.setRole(Role.EMPLOYEE);
        testUser.setPosition("Developer");

        testAuthResponse = new AuthResponse("access-token", "refresh-token");
    }

    @Test
    @DisplayName("create: успешное создание пользователя")
    void create_success() {
        when(userRepository.existsByEmail("john@example.com")).thenReturn(false);
        when(companyRepository.save(any(Company.class))).thenReturn(testCompany);
        when(passwordEncoder.encode("password123")).thenReturn("hashedPassword");
        when(userRepository.save(any(User.class))).thenReturn(testUser);
        when(authService.login(any(LoginRequest.class), any(HttpServletRequest.class)))
                .thenReturn(testAuthResponse);

        CreateUserResponse result = userService.create(validRequest, httpRequest);

        assertThat(result).isNotNull();
        assertThat(result.id()).isEqualTo(1);
        assertThat(result.name()).isEqualTo("John Doe");
        assertThat(result.email()).isEqualTo("john@example.com");
        assertThat(result.accessToken()).isEqualTo("access-token");
        assertThat(result.refreshToken()).isEqualTo("refresh-token");

        verify(userRepository).existsByEmail("john@example.com");
        verify(companyRepository).save(any(Company.class));
        verify(passwordEncoder).encode("password123");
        verify(userRepository).save(any(User.class));
        verify(authService).login(any(LoginRequest.class), any(HttpServletRequest.class));
    }

    @Test
    @DisplayName("create: конфликт email — выбрасывается CONFLICT")
    void create_emailConflict() {
        when(userRepository.existsByEmail("john@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.create(validRequest, httpRequest))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.CONFLICT)
                .hasMessageContaining("Email already exists");

        verify(userRepository, never()).save(any());
        verify(authService, never()).login(any(), any());
    }

    @Test
    @DisplayName("getById: успешное получение пользователя")
    void getById_success() {
        when(userRepository.findById(1)).thenReturn(Optional.of(testUser));
        when(userSkillRepository.findByUserId(1)).thenReturn(List.of());

        UserReadResponse result = userService.getById(1);

        assertThat(result).isNotNull();
        assertThat(result.id()).isEqualTo(1);
        assertThat(result.name()).isEqualTo("John Doe");
        assertThat(result.email()).isEqualTo("john@example.com");

        verify(userRepository).findById(1);
        verify(userSkillRepository).findByUserId(1);
    }

    @Test
    @DisplayName("getById: пользователь не найден — выбрасывается NOT_FOUND")
    void getById_notFound() {
        when(userRepository.findById(999)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.getById(999))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND)
                .hasMessageContaining("User not found");

        verify(userRepository).findById(999);
    }

    @Test
    @DisplayName("getAccountById: успешное получение аккаунта пользователя с навыками и проектами")
    void getAccountById_success() {
        List<SkillAccountResponse> skills = List.of(
                new SkillAccountResponse(1, "Java", 5),
                new SkillAccountResponse(2, "Spring", 4)
        );
        List<ProjectAccountResponse> projects = List.of(
                new ProjectAccountResponse(1, "Project A", "Lead Name", 5, 8.5, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31))
        );

        when(userRepository.findById(1)).thenReturn(Optional.of(testUser));
        when(skillService.getSkillsByUserId(1)).thenReturn(skills);
        when(projectService.getProjectsByUserId(1)).thenReturn(projects);

        UserAccountResponse result = userService.getAccountById(1);

        assertThat(result).isNotNull();
        assertThat(result.id()).isEqualTo(1);
        assertThat(result.name()).isEqualTo("John Doe");
        assertThat(result.email()).isEqualTo("john@example.com");
        assertThat(result.skills()).hasSize(2);
        assertThat(result.skills().getFirst().name()).isEqualTo("Java");
        assertThat(result.projects()).hasSize(1);
        assertThat(result.projects().getFirst().name()).isEqualTo("Project A");

        verify(userRepository).findById(1);
        verify(skillService).getSkillsByUserId(1);
        verify(projectService).getProjectsByUserId(1);
    }

    @Test
    @DisplayName("getAccountById: пользователь не найден — выбрасывается NOT_FOUND")
    void getAccountById_notFound() {
        when(userRepository.findById(999)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.getAccountById(999))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND)
                .hasMessageContaining("User not found");

        verify(userRepository).findById(999);
        verifyNoInteractions(skillService);
        verifyNoInteractions(projectService);
    }

    @Test
    @DisplayName("getByCompanyId: получение всех пользователей компании")
    void getByCompanyId_success() {
        when(userRepository.findByCompanyId(1)).thenReturn(List.of(testUser));

        List<UserReadResponse> result = userService.getByCompanyId(1);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().id()).isEqualTo(1);
        assertThat(result.getFirst().name()).isEqualTo("John Doe");

        verify(userRepository).findByCompanyId(1);
    }

    @Test
    @DisplayName("getAll: получение всех пользователей")
    void getAll_success() {
        when(userRepository.findAll()).thenReturn(List.of(testUser));

        List<UserReadResponse> result = userService.getAll();

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().id()).isEqualTo(1);

        verify(userRepository).findAll();
    }

    @Test
    @DisplayName("getByCompanyIdWithoutReadOnly возвращает тот же результат, что оптимизированный метод")
    void getByCompanyId_baselineAndOptimizedAreEquivalent() {
        when(userRepository.findByCompanyId(1)).thenReturn(List.of(testUser));

        List<UserReadResponse> optimized = userService.getByCompanyId(1);
        List<UserReadResponse> baseline = userService.getByCompanyIdWithoutReadOnly(1);

        assertThat(baseline).isEqualTo(optimized);
        verify(userRepository, times(2)).findByCompanyId(1);
    }

    @Test
    @DisplayName("update: имя и email изменяются, возвращается UserResponse")
    void update_success() {
        when(userRepository.findById(1)).thenReturn(Optional.of(testUser));
        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(userRepository.save(testUser)).thenReturn(testUser);

        var response = userService.update(1, new UserUpdateRequest("New Name", "new@example.com", null));

        assertThat(response.name()).isEqualTo("New Name");
        assertThat(response.email()).isEqualTo("new@example.com");
        assertThat(testUser.getName()).isEqualTo("New Name");
        verify(userRepository).save(testUser);
    }

    @Test
    @DisplayName("update: email уже занят — CONFLICT")
    void update_emailConflict() {
        when(userRepository.findById(1)).thenReturn(Optional.of(testUser));
        when(userRepository.existsByEmail("busy@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.update(1, new UserUpdateRequest(null, "busy@example.com", null)))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.CONFLICT);
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("delete: пользователь удаляется по существующему id")
    void delete_success() {
        when(userRepository.existsById(1)).thenReturn(true);

        userService.delete(1);

        verify(userRepository).deleteById(1);
    }

    @Test
    @DisplayName("delete: пользователь не найден — NOT_FOUND")
    void delete_notFound() {
        when(userRepository.existsById(404)).thenReturn(false);

        assertThatThrownBy(() -> userService.delete(404))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND);
        verify(userRepository, never()).deleteById(any());
    }
}
