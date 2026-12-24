package org.graphbackend.service;

import org.graphbackend.dto.request.EmployeeCreateListRequest;
import org.graphbackend.dto.request.EmployeeCreateRequest;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.User;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserEmployeeServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private CompanyRepository companyRepository;
    @Mock private DepartmentRepository departmentRepository;
    @Mock private UserSkillRepository userSkillRepository;
    @Mock private AuthService authService;
    @Mock private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    @Mock private SkillService skillService;
    @Mock private ProjectService projectService;

    @InjectMocks
    private UserService userService;

    @Test
    void createEmployee_assignsDepartmentFromRequest() {
        Company company = new Company("Test");
        company.setId(1);
        Department department = new Department(company, "Разработка", null);
        department.setId(4);
        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(userRepository.existsByCompanyIdAndName(1, "Новый Сотрудник")).thenReturn(false);
        when(companyRepository.findById(1)).thenReturn(Optional.of(company));
        when(departmentRepository.findById(4)).thenReturn(Optional.of(department));
        when(userRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        userService.createEmployee(new EmployeeCreateListRequest(List.of(
                new EmployeeCreateRequest(1, "Новый Сотрудник", "Разработчик", "new@example.com", 4)
        )));

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<User>> usersCaptor = ArgumentCaptor.forClass(List.class);
        verify(userRepository).saveAll(usersCaptor.capture());
        User saved = usersCaptor.getValue().getFirst();
        assertThat(saved.getDepartment()).isSameAs(department);
        assertThat(saved.getCompany()).isSameAs(company);
        assertThat(saved.getPosition()).isEqualTo("Разработчик");
    }
}
