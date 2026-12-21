package org.graphbackend.service;

import org.graphbackend.dto.request.ProjectCreateRequest;
import org.graphbackend.dto.request.ProjectMemberRequest;
import org.graphbackend.dto.request.ProjectUpdateRequest;
import org.graphbackend.dto.response.ProjectApprovedListResponse;
import org.graphbackend.dto.response.ProjectApprovedResponse;
import org.graphbackend.dto.response.ProjectCreationResponse;
import org.graphbackend.dto.response.ProjectAccountResponse;
import org.graphbackend.dto.response.ProjectMemberInfo;
import lombok.RequiredArgsConstructor;
import org.graphbackend.entities.Project;
import org.graphbackend.entities.ProjectMember;
import org.graphbackend.entities.User;
import org.graphbackend.enums.ProjectStatus;
import org.graphbackend.enums.Role;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.ProjectMemberRepository;
import org.graphbackend.repository.ProjectRepository;
import org.graphbackend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProjectService {
    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;

    @Transactional
    public ProjectCreationResponse create(ProjectCreateRequest request) {
        var random = new Random();

        var company = companyRepository.findById(request.companyId())
                .orElseThrow();
        var lead = userRepository.findById(request.leadId())
                .orElseThrow();

        var teamMembers = new ArrayList<User>();

        if (!request.members().isEmpty()) {
            for (var member : request.members()) {
                var user = userRepository.findById(member.userId())
                        .orElseThrow();

                teamMembers.add(user);
            }
        }

        while (teamMembers.size() < request.teamSizeMin()) {
            var user = userRepository.findAll()
                    .stream()
                    .filter(u -> !teamMembers.contains(u))
                    .findFirst()
                    .orElseThrow();

            teamMembers.add(user);
        }

        BigDecimal teamGrade = BigDecimal.valueOf(random.nextDouble(0, 10)).setScale(2, RoundingMode.HALF_UP);

        var project = new Project(company, lead, teamMembers.size(), teamGrade, request);

        projectRepository.save(project);

        var projectMembers = new ArrayList<ProjectMember>();

        for (var member : teamMembers) {
            var projectMemberRequest = request.members()
                    .stream()
                    .filter(m -> m.userId().equals(member.getId()))
                    .findFirst()
                    .orElse(null);

            var projectMember = new ProjectMember(
                    project,
                    member,
                    member.getRole(),
                    projectMemberRequest != null,
                    LocalDateTime.now()
            );

            projectMembers.add(projectMember);
        }

        projectMemberRepository.saveAll(projectMembers);

        var members = teamMembers.stream().map(m -> new ProjectMemberInfo(
                m.getId(),
                m.getName()
        )).toList();

        return new ProjectCreationResponse(
                project.getId(),
                project.getName(),
                project.getTeamGrade(),
                lead.getId(),
                lead.getName(),
                members
        );
    }

    @Transactional
    public ProjectApprovedResponse confirm(Integer id) {
        var project = projectRepository.findById(id)
                .orElseThrow();

        var members = projectMemberRepository.findByProjectId(project.getId())
                        .stream().map(m -> new ProjectMemberInfo(
                                m.getUser().getId(),
                                m.getUser().getName()))
                .toList();

        project.setStatus(ProjectStatus.ACTIVE);
        project.setStartDate(LocalDate.now());

        return toProjectApprovedResponse(project, members);
    }

    @Transactional
    public ProjectApprovedResponse getProjectById(Integer id) {
        var project = projectRepository.findById(id).filter(p -> !p.getStatus().equals(ProjectStatus.NOT_ACTIVE))
                .orElseThrow();

        var members = projectMemberRepository.findByProjectId(project.getId())
                .stream().map(m -> new ProjectMemberInfo(
                        m.getUser().getId(),
                        m.getUser().getName()))
                .toList();

        return toProjectApprovedResponse(project, members);
    }

    @Transactional
    public List<ProjectApprovedListResponse> getAllProjects() {
        var projects = projectRepository.findAll();

        List<ProjectMember> allMembers = projectMemberRepository.findAllByProjectIn(projects);

        Map<Integer, List<ProjectMember>> membersByProject = allMembers.stream()
                .collect(Collectors.groupingBy(m -> m.getProject().getId()));

        return projects.stream()
                .map(project -> {
                    List<ProjectMember> members = membersByProject.getOrDefault(project.getId(), List.of());
                    return toProjectApprovedListResponse(project, members.size());
                })
                .toList();
    }

    @Transactional
    public ProjectApprovedResponse updateProject(Integer id, ProjectUpdateRequest request) {
        var random = new Random();

        var project = projectRepository.findById(id).filter(p -> !p.getStatus().equals(ProjectStatus.NOT_ACTIVE))
                .orElseThrow();

        var company = companyRepository.findById(request.companyId())
                .orElseThrow();

        var lead = userRepository.findById(request.leadId())
                .orElseThrow();

        List<ProjectMember> currentMembers = projectMemberRepository.findByProjectId(id);

        project.setCompany(company);
        project.setLead(lead);
        project.setName(request.name());
        project.setStatus(request.status());
        project.setStartDate(request.startDate());
        project.setEndDate(request.endDate());

        Map<Integer, ProjectMember> currentMembersMap = currentMembers.stream()
                .collect(Collectors.toMap(m -> m.getUser().getId(), m -> m));

        Set<Integer> newUserIds = request.members().stream()
                .map(ProjectMemberRequest::userId)
                .collect(Collectors.toSet());

        List<ProjectMember> toDelete = currentMembers.stream()
                .filter(m -> !newUserIds.contains(m.getUser().getId()))
                .toList();

        projectMemberRepository.deleteAll(toDelete);

        List<ProjectMember> toAdd = request.members().stream()
                .filter(mr -> !currentMembersMap.containsKey(mr.userId()))
                .map(mr -> {
                    User user = userRepository.findById(mr.userId())
                            .orElseThrow();

                    ProjectMember pm = new ProjectMember();
                    pm.setProject(project);
                    pm.setUser(user);
                    pm.setRole(mr.role() != null ? mr.role() : Role.EMPLOYEE);
                    pm.setIsMandatory(Boolean.TRUE.equals(mr.isMandatory()));
                    pm.setJoinedAt(LocalDateTime.now());
                    return pm;
                })
                .toList();

        if (!toDelete.isEmpty() || !toAdd.isEmpty()) {
            project.setTeamGrade(BigDecimal.valueOf(random.nextDouble(0, 10)).setScale(2, RoundingMode.HALF_UP));
        }

        projectMemberRepository.saveAll(toAdd);

        var members = projectMemberRepository.findByProjectId(project.getId())
                .stream().map(m -> new ProjectMemberInfo(
                        m.getUser().getId(),
                        m.getUser().getName()))
                .toList();

        return toProjectApprovedResponse(project, members);
    }

    @Transactional(readOnly = true)
    public List<ProjectAccountResponse> getProjectsByUserId(Integer userId) {
        return projectMemberRepository.findProjectsByUserId(userId).stream()
                .map(p -> new ProjectAccountResponse(
                        p.getId(),
                        p.getName(),
                        p.getLead() != null ? p.getLead().getName() : null,
                        p.getTeamSize(),
                        p.getTeamGrade() != null ? p.getTeamGrade().doubleValue() : null,
                        p.getStartDate(),
                        p.getEndDate()))
                .toList();
    }

    @Transactional
    public void deleteProject(Integer id) {
        projectMemberRepository.deleteByProjectId(id);
        projectRepository.deleteById(id);
    }

    private ProjectApprovedResponse toProjectApprovedResponse(Project project, List<ProjectMemberInfo> members) {
        return new ProjectApprovedResponse(
                project.getId(),
                project.getName(),
                project.getCompany().getId(),
                project.getLead().getId(),
                project.getLead().getName(),
                project.getTeamSize(),
                project.getTeamGrade(),
                project.getStartDate(),
                project.getEndDate(),
                project.getStatus(),
                members
        );
    }

    private ProjectApprovedListResponse toProjectApprovedListResponse(Project project, Integer teamSize) {
        return new ProjectApprovedListResponse(
                project.getId(),
                project.getName(),
                project.getLead().getName(),
                teamSize,
                project.getTeamGrade(),
                project.getStartDate(),
                project.getEndDate(),
                project.getStatus()
        );
    }
}
