package org.graphbackend.service;

import org.graphbackend.dto.response.GraphSnapshotResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.Project;
import org.graphbackend.entities.ProjectMember;
import org.graphbackend.entities.Skill;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.enums.ProjectStatus;
import org.graphbackend.enums.Role;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.ProjectMemberRepository;
import org.graphbackend.repository.ProjectRepository;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GraphSnapshotServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private DepartmentRepository departmentRepository;
    @Mock private SkillRepository skillRepository;
    @Mock private UserSkillRepository userSkillRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ProjectMemberRepository projectMemberRepository;

    @InjectMocks
    private GraphSnapshotService graphSnapshotService;

    @Test
    @DisplayName("getSnapshot: собирает пользователей, отделы, проекты и навыки одним набором batch-запросов")
    void getSnapshot_aggregatesCompanyData() {
        Company company = new Company("Test Company");
        company.setId(1);
        Department department = new Department(company, "Разработка", null);
        department.setId(2);
        User lead = new User(company, department, "Иван Иванов", "ivan@test.local", "hash",
                Role.DEPARTMENT_HEAD, java.time.LocalDateTime.now(), java.time.LocalDateTime.now(), "Тимлид");
        lead.setId(1);
        department.setHead(lead);
        User employee = new User(company, "Пётр Петров", "petr@test.local", "Разработчик");
        employee.setId(2);

        Skill java = new Skill();
        java.setId(7);
        java.setName("Java");
        java.setCompany(company);
        UserSkill userSkill = new UserSkill();
        userSkill.setUser(lead);
        userSkill.setSkill(java);
        userSkill.setLevel(5);

        Project project = new Project();
        project.setId(10);
        project.setCompany(company);
        project.setLead(lead);
        project.setName("Проект");
        project.setTeamSize(1);
        project.setTeamGrade(new BigDecimal("8.50"));
        project.setStartDate(LocalDate.of(2026, 1, 1));
        project.setStatus(ProjectStatus.ACTIVE);
        ProjectMember projectMember = new ProjectMember();
        projectMember.setProject(project);
        projectMember.setUser(lead);
        projectMember.setRole("Руководитель");

        when(userRepository.findByCompanyId(1)).thenReturn(List.of(lead, employee));
        when(departmentRepository.findByCompanyId(1)).thenReturn(List.of(department));
        when(projectRepository.findByCompanyId(1)).thenReturn(List.of(project));
        when(skillRepository.findByCompanyIdOrCompanyIsNull(1)).thenReturn(List.of(java));
        when(userSkillRepository.findAllByUserIdsWithSkill(List.of(1, 2))).thenReturn(List.of(userSkill));
        when(projectMemberRepository.findAllByProjectIn(List.of(project))).thenReturn(List.of(projectMember));

        GraphSnapshotResponse snapshot = graphSnapshotService.getSnapshot(1);

        assertThat(snapshot.users()).hasSize(2);
        assertThat(snapshot.users().getFirst().role()).isEqualTo("DEPARTMENT_HEAD");
        assertThat(snapshot.users().getFirst().skills()).hasSize(1);
        assertThat(snapshot.users().getFirst().skills().getFirst().grade()).isEqualTo(5);
        assertThat(snapshot.users().getFirst().projects()).extracting("name").containsExactly("Проект");
        assertThat(snapshot.departments()).hasSize(1);
        assertThat(snapshot.departments().getFirst().employeeCount()).isEqualTo(1);
        assertThat(snapshot.departments().getFirst().headName()).isEqualTo("Иван Иванов");
        assertThat(snapshot.projects()).hasSize(1);
        assertThat(snapshot.projects().getFirst().companyId()).isEqualTo(1);
        assertThat(snapshot.projects().getFirst().teamSize()).isEqualTo(1);
        assertThat(snapshot.projects().getFirst().teamGrade()).isEqualByComparingTo("8.50");
        assertThat(snapshot.projects().getFirst().members()).hasSize(1);
        assertThat(snapshot.skills()).hasSize(1);
        assertThat(snapshot.skills().getFirst().name()).isEqualTo("Java");

        verify(userSkillRepository).findAllByUserIdsWithSkill(List.of(1, 2));
        verify(projectMemberRepository).findAllByProjectIn(List.of(project));
        verify(userSkillRepository, never()).findByUserId(any());
    }

    @Test
    @DisplayName("getSnapshot: пустая компания возвращает пустые коллекции без batch-запросов")
    void getSnapshot_emptyCompany() {
        when(userRepository.findByCompanyId(99)).thenReturn(List.of());
        when(departmentRepository.findByCompanyId(99)).thenReturn(List.of());
        when(projectRepository.findByCompanyId(99)).thenReturn(List.of());
        when(skillRepository.findByCompanyIdOrCompanyIsNull(99)).thenReturn(List.of());

        GraphSnapshotResponse snapshot = graphSnapshotService.getSnapshot(99);

        assertThat(snapshot.users()).isEmpty();
        assertThat(snapshot.departments()).isEmpty();
        assertThat(snapshot.projects()).isEmpty();
        assertThat(snapshot.skills()).isEmpty();
        verify(userSkillRepository, never()).findAllByUserIdsWithSkill(anyCollection());
        verify(projectMemberRepository, never()).findAllByProjectIn(any());
    }
}
