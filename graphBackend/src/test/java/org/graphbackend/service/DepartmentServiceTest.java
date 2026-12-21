package org.graphbackend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.graphbackend.dto.request.DepartmentCreateRequest;
import org.graphbackend.dto.response.DepartmentResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.User;
import org.graphbackend.enums.Role;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DepartmentServiceTest {

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private DepartmentService departmentService;

    private DepartmentCreateRequest validRequest;
    private Company testCompany;
    private User testHead;
    private User testEmployer;
    private Department testDepartment;

    @BeforeEach
    void setUp() {
        testCompany = new Company("Test Company");
        testCompany.setId(1);

        testHead = new User(testCompany, "Head User", "head@example.com", "password");
        testHead.setId(1);
        testHead.setRole(Role.ADMIN);
        testHead.setPosition("Department Head");

        testEmployer = new User(testCompany, "Employer User", "employer@example.com", "password");
        testEmployer.setId(2);
        testEmployer.setRole(Role.EMPLOYEE);
        testEmployer.setPosition("Developer");

        testDepartment = new Department(testCompany, "Test Department", testHead);
        testDepartment.setId(1);

        validRequest = new DepartmentCreateRequest(
                "Test Department",
                1,
                1,
                List.of(2)
        );
    }

    @Test
    @DisplayName("create: успешное создание отдела")
    void create_success() {
        when(companyRepository.findById(1)).thenReturn(Optional.of(testCompany));
        when(departmentRepository.existsByNameAndCompanyId("Test Department", 1)).thenReturn(false);
        when(userRepository.findById(1)).thenReturn(Optional.of(testHead));
        when(departmentRepository.findByHeadId(1)).thenReturn(Optional.empty());
        when(departmentRepository.save(any(Department.class))).thenReturn(testDepartment);
        when(userRepository.findById(2)).thenReturn(Optional.of(testEmployer));

        DepartmentResponse result = departmentService.create(validRequest);

        assertThat(result).isNotNull();
        assertThat(result.id()).isEqualTo(1);
        assertThat(result.name()).isEqualTo("Test Department");
        assertThat(result.companyId()).isEqualTo(1);
        assertThat(result.headName()).isEqualTo("Head User");

        verify(companyRepository).findById(1);
        verify(departmentRepository).existsByNameAndCompanyId("Test Department", 1);
        verify(userRepository).findById(1);
        verify(departmentRepository).save(any(Department.class));
        verify(userRepository).saveAll(any());
    }

    @Test
    @DisplayName("create: компания не найдена — выбрасывается NOT_FOUND")
    void create_companyNotFound() {
        when(companyRepository.findById(1)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> departmentService.create(validRequest))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND)
                .hasMessageContaining("Company not found: 1");

        verify(companyRepository).findById(1);
        verify(departmentRepository, never()).save(any());
    }

    @Test
    @DisplayName("create: конфликт имени отдела — выбрасывается CONFLICT")
    void create_nameConflict() {
        when(companyRepository.findById(1)).thenReturn(Optional.of(testCompany));
        when(departmentRepository.existsByNameAndCompanyId("Test Department", 1)).thenReturn(true);

        assertThatThrownBy(() -> departmentService.create(validRequest))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.CONFLICT)
                .hasMessageContaining("already exists");

        verify(departmentRepository, never()).save(any());
    }

    @Test
    @DisplayName("create: руководитель не найден — выбрасывается NOT_FOUND")
    void create_headNotFound() {
        when(companyRepository.findById(1)).thenReturn(Optional.of(testCompany));
        when(departmentRepository.existsByNameAndCompanyId("Test Department", 1)).thenReturn(false);
        when(userRepository.findById(1)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> departmentService.create(validRequest))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND)
                .hasMessageContaining("Head user not found: 1");

        verify(departmentRepository, never()).save(any());
    }

    @Test
    @DisplayName("getById: успешное получение отдела")
    void getById_success() {
        when(departmentRepository.findById(1)).thenReturn(Optional.of(testDepartment));

        Department found = departmentRepository.findById(1).orElseThrow();

        assertThat(found).isNotNull();
        assertThat(found.getId()).isEqualTo(1);
        assertThat(found.getName()).isEqualTo("Test Department");

        verify(departmentRepository).findById(1);
    }

    @Test
    @DisplayName("getById: отдел не найден — выбрасывается NOT_FOUND")
    void getById_notFound() {
        when(departmentRepository.findById(999)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> departmentService.getById(999))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND)
                .hasMessageContaining("Department not found: 999");

        verify(departmentRepository).findById(999);
    }

    @Test
    @DisplayName("getByCompanyId: получение всех отделов компании")
    void getByCompanyId_success() {
        when(departmentRepository.findByCompanyId(1)).thenReturn(List.of(testDepartment));

        List<Department> departments = departmentRepository.findByCompanyId(1);

        assertThat(departments).hasSize(1);
        assertThat(departments.getFirst().getId()).isEqualTo(1);
        assertThat(departments.getFirst().getName()).isEqualTo("Test Department");

        verify(departmentRepository).findByCompanyId(1);
    }

    @Test
    @DisplayName("getByCompanyId: нет отделов — возвращается пустой список")
    void getByCompanyId_empty() {
        when(departmentRepository.findByCompanyId(1)).thenReturn(List.of());

        List<Department> departments = departmentRepository.findByCompanyId(1);

        assertThat(departments).isEmpty();

        verify(departmentRepository).findByCompanyId(1);
    }
}