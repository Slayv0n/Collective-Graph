package org.graphbackend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.graphbackend.dto.response.ProjectAccountResponse;
import org.graphbackend.entities.Project;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.ProjectMemberRepository;
import org.graphbackend.repository.ProjectRepository;
import org.graphbackend.repository.UserRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private ProjectMemberRepository projectMemberRepository;

    @InjectMocks
    private ProjectService projectService;

    @BeforeEach
    void setUp() {
    }

    @Test
    @DisplayName("getProjectsByUserId: успешное получение проектов пользователя")
    void getProjectsByUserId_success() {
        org.graphbackend.entities.User lead = new org.graphbackend.entities.User();
        lead.setId(1);
        lead.setName("Lead Name");

        Project project1 = new Project();
        project1.setId(1);
        project1.setName("Project A");
        project1.setLead(lead);
        project1.setTeamSize(5);
        project1.setTeamGrade(java.math.BigDecimal.valueOf(8.5));
        project1.setStartDate(LocalDate.of(2026, 1, 1));
        project1.setEndDate(LocalDate.of(2026, 12, 31));

        Project project2 = new Project();
        project2.setId(2);
        project2.setName("Project B");
        project2.setLead(lead);
        project2.setTeamSize(3);
        project2.setTeamGrade(java.math.BigDecimal.valueOf(7.0));
        project2.setStartDate(LocalDate.of(2026, 2, 1));
        project2.setEndDate(LocalDate.of(2026, 11, 30));

        when(projectMemberRepository.findProjectsByUserId(2)).thenReturn(List.of(project1, project2));

        List<ProjectAccountResponse> result = projectService.getProjectsByUserId(2);

        assertThat(result).hasSize(2);
        assertThat(result.getFirst().id()).isEqualTo(1);
        assertThat(result.getFirst().name()).isEqualTo("Project A");
        assertThat(result.getFirst().leadName()).isEqualTo("Lead Name");
        assertThat(result.getFirst().teamQuantity()).isEqualTo(5);
        assertThat(result.getFirst().teamGrade()).isEqualTo(8.5);
        assertThat(result.getFirst().startDate()).isEqualTo(LocalDate.of(2026, 1, 1));
        assertThat(result.getFirst().endDate()).isEqualTo(LocalDate.of(2026, 12, 31));

        assertThat(result.get(1).id()).isEqualTo(2);
        assertThat(result.get(1).name()).isEqualTo("Project B");

        verify(projectMemberRepository).findProjectsByUserId(2);
    }

    @Test
    @DisplayName("getProjectsByUserId: нет проектов — возвращается пустой список")
    void getProjectsByUserId_empty() {
        when(projectMemberRepository.findProjectsByUserId(999)).thenReturn(List.of());

        List<ProjectAccountResponse> result = projectService.getProjectsByUserId(999);

        assertThat(result).isNotNull();
        assertThat(result).isEmpty();

        verify(projectMemberRepository).findProjectsByUserId(999);
    }
}
