package org.graphbackend.service;

import org.graphbackend.dto.request.ProjectCreateRequest;
import org.graphbackend.dto.request.ProjectMemberRequest;
import org.graphbackend.dto.request.ProjectRequiredSkillRequest;
import org.graphbackend.dto.response.ProjectCreationResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Project;
import org.graphbackend.entities.ProjectMember;
import org.graphbackend.entities.Skill;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.enums.ProjectStatus;
import org.graphbackend.enums.Role;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.ProjectMemberRepository;
import org.graphbackend.repository.ProjectRepository;
import org.graphbackend.repository.ProjectRequiredSkillRepository;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.atLeast;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProjectWorkflowServiceTest {

    @Mock private CompanyRepository companyRepository;
    @Mock private UserRepository userRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ProjectMemberRepository projectMemberRepository;
    @Mock private ProjectRequiredSkillRepository projectRequiredSkillRepository;
    @Mock private SkillRepository skillRepository;
    @Mock private UserSkillRepository userSkillRepository;

    @InjectMocks
    private ProjectService projectService;

    @Test
    void create_setsPlannedStatusCalculatesGradeAndStoresRequiredSkills() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead@example.com", "Developer");
        lead.setId(1);
        User employee = new User(company, "Employee", "employee@example.com", "Developer");
        employee.setId(2);
        Skill java = new Skill();
        java.setId(101);
        java.setName("Java");

        when(companyRepository.findById(1)).thenReturn(Optional.of(company));
        when(userRepository.findById(1)).thenReturn(Optional.of(lead));
        when(userRepository.findById(2)).thenReturn(Optional.of(employee));
        when(userSkillRepository.findByUserId(1)).thenReturn(List.of(userSkill(lead, java, 5)));
        when(userSkillRepository.findByUserId(2)).thenReturn(List.of(userSkill(employee, java, 3)));
        when(projectRepository.save(any(Project.class))).thenAnswer(invocation -> {
            Project project = invocation.getArgument(0);
            if (project.getId() == null) project.setId(10);
            return project;
        });
        when(projectMemberRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));
        when(projectMemberRepository.findAll()).thenReturn(List.of());
        when(skillRepository.findById(101)).thenReturn(Optional.of(java));
        when(projectRequiredSkillRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        ProjectCreateRequest request = new ProjectCreateRequest(
                1,
                1,
                "Новый проект",
                2,
                3,
                35,
                List.of(
                        new ProjectMemberRequest(1, Role.ADMIN, true),
                        new ProjectMemberRequest(2, Role.EMPLOYEE, false)
                ),
                List.of(new ProjectRequiredSkillRequest(101, 3))
        );

        ProjectCreationResponse response = projectService.create(request);

        assertThat(response.teamGrade()).isEqualByComparingTo("7.03");
        assertThat(response.members()).extracting("userId").containsExactly(1, 2);

        ArgumentCaptor<Project> projectCaptor = ArgumentCaptor.forClass(Project.class);
        verify(projectRepository, atLeast(2)).save(projectCaptor.capture());
        Project saved = projectCaptor.getAllValues().getLast();
        assertThat(saved.getStatus()).isEqualTo(ProjectStatus.PLANNED);
        assertThat(saved.getStartDate()).isNull();
        assertThat(saved.getTeamSize()).isEqualTo(2);
        assertThat(saved.getTeamGrade()).isEqualByComparingTo("7.03");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<ProjectMember>> membersCaptor = ArgumentCaptor.forClass(List.class);
        verify(projectMemberRepository).saveAll(membersCaptor.capture());
        ProjectMember nonMandatory = membersCaptor.getValue().stream()
                .filter(member -> member.getUser().getId().equals(2))
                .findFirst()
                .orElseThrow();
        assertThat(nonMandatory.getIsMandatory()).isFalse();
        assertThat(nonMandatory.getRole()).isEqualTo("EMPLOYEE");

        verify(projectRequiredSkillRepository).saveAll(anyList());
    }

    @Test
    void confirm_activatesPlannedProjectAndKeepsExistingStartDate() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead@example.com", "Developer");
        lead.setId(1);
        Project project = new Project();
        project.setId(5);
        project.setCompany(company);
        project.setLead(lead);
        project.setName("Planned project");
        project.setStatus(ProjectStatus.PLANNED);
        project.setTeamSize(1);
        project.setTeamGrade(new java.math.BigDecimal("7.03"));

        when(projectRepository.findById(5)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectId(5)).thenReturn(List.of());

        var response = projectService.confirm(5);

        assertThat(response.status()).isEqualTo(ProjectStatus.ACTIVE);
        assertThat(response.startDate()).isEqualTo(LocalDate.now());
        assertThat(project.getStatus()).isEqualTo(ProjectStatus.ACTIVE);
    }

    @Test
    void updateStatus_setsArbitraryStatusAndSetsStartDateOnlyWhenActivated() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead@example.com", "Developer");
        lead.setId(1);
        Project project = new Project();
        project.setId(6);
        project.setCompany(company);
        project.setLead(lead);
        project.setName("Status project");
        project.setStatus(ProjectStatus.PLANNED);
        project.setTeamSize(1);
        project.setTeamGrade(new java.math.BigDecimal("7.03"));
        when(projectRepository.findById(6)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectId(6)).thenReturn(List.of());

        var completed = projectService.updateStatus(6, ProjectStatus.COMPLETED);
        assertThat(completed.status()).isEqualTo(ProjectStatus.COMPLETED);
        assertThat(project.getStartDate()).isNull();
        assertThat(completed.endDate()).isEqualTo(LocalDate.now());

        var active = projectService.updateStatus(6, ProjectStatus.ACTIVE);
        assertThat(active.status()).isEqualTo(ProjectStatus.ACTIVE);
        assertThat(active.startDate()).isEqualTo(LocalDate.now());
        assertThat(active.endDate()).isEqualTo(LocalDate.now());
        verify(projectRepository, times(2)).save(project);
    }

    @Test
    void updateStatus_keepsExistingStartDateWhenActivated() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead@example.com", "Developer");
        lead.setId(1);
        LocalDate startDate = LocalDate.of(2026, 1, 15);
        Project project = new Project();
        project.setId(7);
        project.setCompany(company);
        project.setLead(lead);
        project.setName("Started project");
        project.setStatus(ProjectStatus.PLANNED);
        project.setStartDate(startDate);
        project.setTeamSize(1);
        project.setTeamGrade(new java.math.BigDecimal("7.03"));
        when(projectRepository.findById(7)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectId(7)).thenReturn(List.of());

        var response = projectService.updateStatus(7, ProjectStatus.ACTIVE);

        assertThat(response.status()).isEqualTo(ProjectStatus.ACTIVE);
        assertThat(response.startDate()).isEqualTo(startDate);
    }

    @Test
    void updateStatus_setsEndDateForCancelledAndKeepsExistingEndDate() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead@example.com", "Developer");
        lead.setId(1);
        Project project = new Project();
        project.setId(9);
        project.setCompany(company);
        project.setLead(lead);
        project.setName("Cancelled project");
        project.setStatus(ProjectStatus.ACTIVE);
        project.setTeamSize(1);
        project.setTeamGrade(new java.math.BigDecimal("7.03"));
        when(projectRepository.findById(9)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectId(9)).thenReturn(List.of());

        var cancelled = projectService.updateStatus(9, ProjectStatus.CANCELLED);
        assertThat(cancelled.endDate()).isEqualTo(LocalDate.now());

        LocalDate fixedEndDate = LocalDate.of(2026, 5, 1);
        project.setEndDate(fixedEndDate);
        var completed = projectService.updateStatus(9, ProjectStatus.COMPLETED);
        assertThat(completed.endDate()).isEqualTo(fixedEndDate);
    }

    @Test
    void updateDates_setsBothDatesAndAllowsClearing() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead@example.com", "Developer");
        lead.setId(1);
        Project project = new Project();
        project.setId(10);
        project.setCompany(company);
        project.setLead(lead);
        project.setName("Dated project");
        project.setStatus(ProjectStatus.ACTIVE);
        project.setTeamSize(1);
        project.setTeamGrade(new java.math.BigDecimal("7.03"));
        when(projectRepository.findById(10)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectId(10)).thenReturn(List.of());

        var dated = projectService.updateDates(10, LocalDate.of(2026, 2, 1), LocalDate.of(2026, 6, 30));
        assertThat(dated.startDate()).isEqualTo(LocalDate.of(2026, 2, 1));
        assertThat(dated.endDate()).isEqualTo(LocalDate.of(2026, 6, 30));
        verify(projectRepository).save(project);

        var cleared = projectService.updateDates(10, null, null);
        assertThat(cleared.startDate()).isNull();
        assertThat(cleared.endDate()).isNull();
    }

    @Test
    void updateDates_rejectsEndBeforeStart() {
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> projectService.updateDates(
                10, LocalDate.of(2026, 2, 1), LocalDate.of(2026, 1, 31)
        ))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                .hasMessageContaining("before start date");
    }

    @Test
    void deleteProject_removesRequiredSkillsAndMembersBeforeProject() {
        when(projectRepository.existsById(7)).thenReturn(true);

        projectService.deleteProject(7);

        verify(projectRequiredSkillRepository).deleteByProjectId(7);
        verify(projectMemberRepository).deleteByProjectId(7);
        verify(projectRepository).deleteById(7);
    }

    @Test
    void getProjectById_returnsCompanyLeadAndMembers() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead@example.com", "Developer");
        lead.setId(1);
        Project project = new Project();
        project.setId(5);
        project.setCompany(company);
        project.setLead(lead);
        project.setName("Project");
        project.setTeamSize(1);
        project.setTeamGrade(new java.math.BigDecimal("8.00"));
        project.setStatus(ProjectStatus.ACTIVE);
        ProjectMember member = new ProjectMember();
        member.setProject(project);
        member.setUser(lead);
        member.setRole("Руководитель");
        when(projectRepository.findById(5)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectId(5)).thenReturn(List.of(member));

        var response = projectService.getProjectById(5);

        assertThat(response.companyId()).isEqualTo(1);
        assertThat(response.leadName()).isEqualTo("Lead");
        assertThat(response.members()).hasSize(1);
        assertThat(response.members().getFirst().name()).isEqualTo("Lead");
    }

    @Test
    void getProjectById_missingProjectThrowsNotFound() {
        when(projectRepository.findById(404)).thenReturn(Optional.empty());

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> projectService.getProjectById(404))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class);
    }

    @Test
    void getAllProjects_optimizedAndBaselineReturnSameRows() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead@example.com", "Developer");
        lead.setId(1);
        Project project = new Project();
        project.setId(8);
        project.setCompany(company);
        project.setLead(lead);
        project.setName("Project");
        project.setTeamSize(2);
        project.setTeamGrade(new java.math.BigDecimal("8.00"));
        project.setStatus(ProjectStatus.ACTIVE);
        ProjectMember member = new ProjectMember();
        member.setProject(project);
        member.setUser(lead);
        member.setRole("EMPLOYEE");
        when(projectRepository.findAll()).thenReturn(List.of(project));
        when(projectMemberRepository.findAllByProjectIn(List.of(project))).thenReturn(List.of(member));

        var optimized = projectService.getAllProjects();
        var baseline = projectService.getAllProjectsWithoutReadOnly();

        assertThat(optimized).hasSize(1);
        assertThat(optimized.getFirst().companyId()).isEqualTo(1);
        assertThat(optimized.getFirst().teamSize()).isEqualTo(1);
        assertThat(optimized.getFirst().leadName()).isEqualTo("Lead");
        assertThat(baseline).isEqualTo(optimized);
        verify(projectRepository, times(2)).findAll();
    }

    @Test
    void calculateTeamGrade_emptyTeamReturnsMinimum() {
        assertThat(projectService.calculateTeamGrade(List.of(), null, List.of()))
                .isEqualByComparingTo("1.00");
    }

    @Test
    void create_allowsZeroTeamSizeLimitsAndKeepsLead() {
        Company company = new Company("Test");
        company.setId(1);
        User lead = new User(company, "Lead", "lead-zero@example.com", "Developer");
        lead.setId(1);
        when(companyRepository.findById(1)).thenReturn(Optional.of(company));
        when(userRepository.findById(1)).thenReturn(Optional.of(lead));
        when(projectRepository.save(any(Project.class))).thenAnswer(invocation -> {
            Project project = invocation.getArgument(0);
            if (project.getId() == null) project.setId(11);
            return project;
        });
        when(projectMemberRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));
        when(projectMemberRepository.findAll()).thenReturn(List.of());
        when(userSkillRepository.findByUserId(1)).thenReturn(List.of());

        ProjectCreateRequest request = new ProjectCreateRequest(
                1, 1, "Проект с нулевым диапазоном", 0, 0, 0,
                List.of(), List.of()
        );

        ProjectCreationResponse response = projectService.create(request);

        assertThat(response.members()).hasSize(1);
        assertThat(response.members().getFirst().userId()).isEqualTo(1);
        assertThat(response.teamGrade()).isEqualByComparingTo("7.30");
    }

    private UserSkill userSkill(User user, Skill skill, int level) {
        UserSkill userSkill = new UserSkill();
        userSkill.setUser(user);
        userSkill.setSkill(skill);
        userSkill.setLevel(level);
        return userSkill;
    }
}
