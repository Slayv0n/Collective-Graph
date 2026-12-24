package org.graphbackend.service;

import org.graphbackend.dto.request.DepartmentCreateRequest;
import org.graphbackend.dto.request.DepartmentUpdateRequest;
import org.graphbackend.dto.response.DepartmentListResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.User;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyIterable;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DepartmentOperationsTest {

    @Mock private DepartmentRepository departmentRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private DepartmentService departmentService;

    private Company company;
    private Department department;
    private User head;
    private User employee;

    @BeforeEach
    void setUp() {
        company = new Company("Test");
        company.setId(1);
        head = new User(company, "Руководитель", "head@test.local", "Тимлид");
        head.setId(10);
        employee = new User(company, "Сотрудник", "employee@test.local", "Разработчик");
        employee.setId(11);
        department = new Department(company, "Разработка", head);
        department.setId(2);
        head.setDepartment(department);
        employee.setDepartment(department);
    }

    @Test
    @DisplayName("getByCompanyId: read-only и базовый вариант возвращают одинаковые карточки отделов")
    void getByCompanyId_variantsReturnSameData() {
        when(departmentRepository.findByCompanyId(1)).thenReturn(List.of(department));
        when(userRepository.findByDepartmentId(2)).thenReturn(List.of(head, employee));

        List<DepartmentListResponse> optimized = departmentService.getByCompanyId(1);
        List<DepartmentListResponse> baseline = departmentService.getByCompanyIdWithoutReadOnly(1);

        assertThat(baseline).isEqualTo(optimized);
        assertThat(optimized).hasSize(1);
        DepartmentListResponse row = optimized.getFirst();
        assertThat(row.name()).isEqualTo("Разработка");
        assertThat(row.headName()).isEqualTo("Руководитель");
        assertThat(row.employeeCount()).isEqualTo(2);
        assertThat(row.employers()).extracting("name").containsExactly("Руководитель", "Сотрудник");
        verify(userRepository, times(2)).findByDepartmentId(2);
    }

    @Test
    @DisplayName("bindUser: сотрудник привязывается к отделу своей компании")
    void bindUser_success() {
        when(userRepository.findById(11)).thenReturn(Optional.of(employee));
        when(departmentRepository.findById(2)).thenReturn(Optional.of(department));
        when(userRepository.save(employee)).thenReturn(employee);
        when(userRepository.findByDepartmentId(2)).thenReturn(List.of(head, employee));

        var response = departmentService.bindUser(2, 11);

        assertThat(employee.getDepartment()).isSameAs(department);
        assertThat(response.id()).isEqualTo(2);
        assertThat(response.employers()).hasSize(2);
        verify(userRepository).save(employee);
    }

    @Test
    @DisplayName("bindUser: разные компании — CONFLICT")
    void bindUser_companyConflict() {
        Company other = new Company("Other");
        other.setId(2);
        employee.setCompany(other);
        when(userRepository.findById(11)).thenReturn(Optional.of(employee));
        when(departmentRepository.findById(2)).thenReturn(Optional.of(department));

        assertThatThrownBy(() -> departmentService.bindUser(2, 11))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.CONFLICT);
        verify(userRepository, never()).save(employee);
    }

    @Test
    @DisplayName("delete: отсутствующий отдел — NOT_FOUND")
    void delete_notFound() {
        when(departmentRepository.existsById(99)).thenReturn(false);

        assertThatThrownBy(() -> departmentService.delete(99))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND);
        verify(departmentRepository, never()).deleteById(99);
    }

    @Test
    @DisplayName("update: меняет название, руководителя и состав сотрудников отдела")
    void update_changesHeadAndEmployees() {
        User addedEmployee = new User(company, "Новый сотрудник", "new@test.local", "Developer");
        addedEmployee.setId(13);

        when(departmentRepository.findById(2)).thenReturn(Optional.of(department));
        when(departmentRepository.findByNameAndCompanyId("Новое название", 1)).thenReturn(Optional.empty());
        when(departmentRepository.findByHeadId(11)).thenReturn(Optional.empty());
        when(userRepository.findById(11)).thenReturn(Optional.of(employee));
        when(userRepository.findById(13)).thenReturn(Optional.of(addedEmployee));
        when(userRepository.findByDepartmentId(2)).thenReturn(List.of(head, employee));
        var response = departmentService.update(2, new DepartmentUpdateRequest(
                "Новое название", 11, List.of(13)
        ));

        assertThat(response.name()).isEqualTo("Новое название");
        assertThat(response.headName()).isEqualTo("Сотрудник");
        assertThat(department.getHead()).isSameAs(employee);
        assertThat(employee.getDepartment()).isSameAs(department);
        assertThat(employee.getDepartment()).isSameAs(department);
        assertThat(addedEmployee.getDepartment()).isSameAs(department);
        assertThat(head.getDepartment()).isNull();
        verify(userRepository).saveAll(anyIterable());
    }

    @Test
    @DisplayName("update: руководитель из другого отдела запрещён")
    void update_rejectsHeadFromAnotherDepartment() {
        User otherHead = new User(company, "Из другого отдела", "other@test.local", "Lead");
        otherHead.setId(12);
        Department otherDepartment = new Department(company, "Другой отдел", otherHead);
        otherDepartment.setId(3);
        otherHead.setDepartment(otherDepartment);
        when(departmentRepository.findById(2)).thenReturn(Optional.of(department));
        when(departmentRepository.findByNameAndCompanyId("Новое название", 1)).thenReturn(Optional.empty());
        when(userRepository.findById(12)).thenReturn(Optional.of(otherHead));

        assertThatThrownBy(() -> departmentService.update(2, new DepartmentUpdateRequest(
                "Новое название", 12, List.of()
        )))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.CONFLICT)
                .hasMessageContaining("another department");
        verify(departmentRepository, never()).save(any());
        verify(userRepository, never()).saveAll(anyIterable());
    }

    @Test
    @DisplayName("create: сотрудник из существующего отдела не может стать руководителем нового")
    void create_rejectsHeadFromExistingDepartment() {
        when(companyRepository.findById(1)).thenReturn(Optional.of(company));
        when(departmentRepository.existsByNameAndCompanyId("Новый отдел", 1)).thenReturn(false);
        when(userRepository.findById(10)).thenReturn(Optional.of(head));

        assertThatThrownBy(() -> departmentService.create(new DepartmentCreateRequest(
                "Новый отдел", 1, 10, List.of()
        )))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.CONFLICT)
                .hasMessageContaining("another department");
        verify(departmentRepository, never()).save(any());
    }
}
