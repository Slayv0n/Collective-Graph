package org.graphbackend.service;

import lombok.RequiredArgsConstructor;
import org.graphbackend.dto.response.DepartmentListResponse;
import org.graphbackend.dto.response.GraphSnapshotResponse;
import org.graphbackend.dto.response.GraphUserResponse;
import org.graphbackend.dto.response.ProjectAccountResponse;
import org.graphbackend.dto.response.ProjectApprovedResponse;
import org.graphbackend.dto.response.ProjectMemberInfo;
import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.dto.response.SkillResponse;
import org.graphbackend.dto.response.UserDepartmentResponse;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.Project;
import org.graphbackend.entities.ProjectMember;
import org.graphbackend.entities.Skill;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.ProjectMemberRepository;
import org.graphbackend.repository.ProjectRepository;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class GraphSnapshotService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final SkillRepository skillRepository;
    private final UserSkillRepository userSkillRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;

    @Transactional(readOnly = true)
    public GraphSnapshotResponse getSnapshot(Integer companyId) {
        List<User> users = userRepository.findByCompanyId(companyId);
        List<Department> departments = departmentRepository.findByCompanyId(companyId);
        List<Project> projects = projectRepository.findByCompanyId(companyId);
        List<Skill> skills = skillRepository.findByCompanyIdOrCompanyIsNull(companyId);

        Map<Integer, List<SkillAccountResponse>> skillsByUser = new HashMap<>();
        List<Integer> userIds = users.stream().map(User::getId).toList();
        if (!userIds.isEmpty()) {
            for (UserSkill userSkill : userSkillRepository.findAllByUserIdsWithSkill(userIds)) {
                skillsByUser
                        .computeIfAbsent(userSkill.getUser().getId(), key -> new ArrayList<>())
                        .add(new SkillAccountResponse(
                                userSkill.getSkill().getId(),
                                userSkill.getSkill().getName(),
                                userSkill.getLevel()
                        ));
            }
        }

        Map<Integer, List<ProjectMember>> membersByProject = new LinkedHashMap<>();
        if (!projects.isEmpty()) {
            for (ProjectMember member : projectMemberRepository.findAllByProjectIn(projects)) {
                membersByProject
                        .computeIfAbsent(member.getProject().getId(), key -> new ArrayList<>())
                        .add(member);
            }
        }

        Map<Integer, List<ProjectAccountResponse>> projectsByUser = new HashMap<>();
        List<ProjectApprovedResponse> projectResponses = new ArrayList<>();
        for (Project project : projects) {
            List<ProjectMember> members = membersByProject.getOrDefault(project.getId(), List.of());
            int teamSize = members.isEmpty()
                    ? (project.getTeamSize() != null ? project.getTeamSize() : 0)
                    : members.size();
            String leadName = project.getLead() != null ? project.getLead().getName() : "Не назначен";
            ProjectAccountResponse account = new ProjectAccountResponse(
                    project.getId(),
                    project.getName(),
                    project.getLead() != null ? project.getLead().getName() : null,
                    teamSize,
                    project.getTeamGrade() != null ? project.getTeamGrade().doubleValue() : null,
                    project.getStartDate(),
                    project.getEndDate()
            );
            List<ProjectMemberInfo> memberInfos = members.stream()
                    .map(member -> new ProjectMemberInfo(
                            member.getUser().getId(),
                            member.getUser().getName()
                    ))
                    .toList();
            for (ProjectMemberInfo member : memberInfos) {
                projectsByUser
                        .computeIfAbsent(member.userId(), key -> new ArrayList<>())
                        .add(account);
            }

            projectResponses.add(new ProjectApprovedResponse(
                    project.getId(),
                    project.getName(),
                    project.getCompany().getId(),
                    project.getLead() != null ? project.getLead().getId() : null,
                    leadName,
                    teamSize,
                    project.getTeamGrade(),
                    project.getStartDate(),
                    project.getEndDate(),
                    project.getStatus(),
                    memberInfos
            ));
        }

        Map<Integer, List<User>> usersByDepartment = new HashMap<>();
        for (User user : users) {
            if (user.getDepartment() != null) {
                usersByDepartment
                        .computeIfAbsent(user.getDepartment().getId(), key -> new ArrayList<>())
                        .add(user);
            }
        }
        List<DepartmentListResponse> departmentResponses = new ArrayList<>();
        for (Department department : departments) {
            List<User> employers = new ArrayList<>(
                    usersByDepartment.getOrDefault(department.getId(), List.of())
            );
            Integer headId = department.getHead() != null ? department.getHead().getId() : null;
            employers.sort(Comparator
                    .comparing((User user) -> headId == null || !headId.equals(user.getId()))
                    .thenComparing(User::getName, String.CASE_INSENSITIVE_ORDER));
            List<UserDepartmentResponse> employerRows = employers.stream()
                    .map(user -> new UserDepartmentResponse(
                            user.getId(),
                            user.getName(),
                            user.getEmail(),
                            user.getPosition() != null ? user.getPosition() : "Сотрудник"
                    ))
                    .toList();
            departmentResponses.add(new DepartmentListResponse(
                    department.getId(),
                    department.getName(),
                    department.getCompany().getId(),
                    department.getHead() != null ? department.getHead().getName() : "Не назначен",
                    headId != null ? headId : 0,
                    employerRows.size(),
                    5.0,
                    employerRows
            ));
        }

        List<GraphUserResponse> userResponses = users.stream()
                .map(user -> new GraphUserResponse(
                        user.getId(),
                        user.getName(),
                        user.getEmail(),
                        null,
                        user.getDepartment() != null ? user.getDepartment().getName() : null,
                        user.getDepartment() != null ? user.getDepartment().getId() : null,
                        user.getPosition(),
                        user.getRole() != null ? user.getRole().name() : null,
                        skillsByUser.getOrDefault(user.getId(), List.of()),
                        projectsByUser.getOrDefault(user.getId(), List.of())
                ))
                .toList();

        List<SkillResponse> skillResponses = skills.stream()
                .map(skill -> new SkillResponse(
                        skill.getId(),
                        skill.getName(),
                        skill.getCompany() != null ? skill.getCompany().getId() : null
                ))
                .toList();

        return new GraphSnapshotResponse(userResponses, departmentResponses, projectResponses, skillResponses);
    }
}
