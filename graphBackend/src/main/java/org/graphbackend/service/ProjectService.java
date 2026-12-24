package org.graphbackend.service;

import lombok.RequiredArgsConstructor;
import org.graphbackend.dto.request.ProjectCreateRequest;
import org.graphbackend.dto.request.ProjectMemberRequest;
import org.graphbackend.dto.request.ProjectRequiredSkillRequest;
import org.graphbackend.dto.request.ProjectUpdateRequest;
import org.graphbackend.dto.response.ProjectAccountResponse;
import org.graphbackend.dto.response.ProjectApprovedListResponse;
import org.graphbackend.dto.response.ProjectApprovedResponse;
import org.graphbackend.dto.response.ProjectCreationResponse;
import org.graphbackend.dto.response.ProjectMemberInfo;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Project;
import org.graphbackend.entities.ProjectMember;
import org.graphbackend.entities.ProjectRequiredSkill;
import org.graphbackend.entities.Skill;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.enums.ProjectStatus;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.ProjectMemberRepository;
import org.graphbackend.repository.ProjectRepository;
import org.graphbackend.repository.ProjectRequiredSkillRepository;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProjectService {
    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectRequiredSkillRepository projectRequiredSkillRepository;
    private final SkillRepository skillRepository;
    private final UserSkillRepository userSkillRepository;

    @Transactional
    public ProjectCreationResponse create(ProjectCreateRequest request) {
        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Company not found: " + request.companyId()));
        if (request.leadId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project lead is required");
        }
        User lead = userRepository.findById(request.leadId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Lead user not found: " + request.leadId()));
        ensureSameCompany(lead, company, "Lead user");

        int minSize = request.teamSizeMin() != null
                ? Math.max(0, Math.min(99, request.teamSizeMin()))
                : 3;
        int maxSize = request.teamSizeMax() != null
                ? Math.max(1, Math.max(minSize, Math.min(99, request.teamSizeMax())))
                : Math.max(minSize, 5);

        Map<Integer, User> team = new LinkedHashMap<>();
        Map<Integer, ProjectMemberRequest> memberRequests = new LinkedHashMap<>();
        team.put(lead.getId(), lead);

        if (request.members() != null) {
            for (ProjectMemberRequest memberRequest : request.members()) {
                if (memberRequest == null || memberRequest.userId() == null) continue;
                User user = userRepository.findById(memberRequest.userId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "User not found: " + memberRequest.userId()));
                ensureSameCompany(user, company, "User");
                if (team.size() >= maxSize && !team.containsKey(user.getId())) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Team size exceeds the allowed maximum: " + maxSize);
                }
                team.putIfAbsent(user.getId(), user);
                memberRequests.putIfAbsent(user.getId(), memberRequest);
            }
        }

        if (team.size() < minSize) {
            for (User candidate : userRepository.findByCompanyId(company.getId())) {
                if (team.size() >= minSize) break;
                team.putIfAbsent(candidate.getId(), candidate);
            }
        }

        Project project = new Project(company, lead, team.size(), null, request);
        projectRepository.save(project);

        LocalDateTime now = LocalDateTime.now();
        List<ProjectMember> projectMembers = team.values().stream()
                .map(user -> {
                    ProjectMemberRequest memberRequest = memberRequests.get(user.getId());
                    String role = memberRequest != null && memberRequest.role() != null
                            ? memberRequest.role().name()
                            : user.getRole().name();
                    boolean mandatory = user.getId().equals(lead.getId())
                            || (memberRequest != null && Boolean.TRUE.equals(memberRequest.isMandatory()));
                    return new ProjectMember(project, user, role, mandatory, now);
                })
                .toList();
        projectMemberRepository.saveAll(projectMembers);

        List<Integer> requiredSkillIds = saveRequiredSkills(project, request.requiredSkills(), company);
        BigDecimal teamGrade = calculateTeamGrade(
                new ArrayList<>(team.keySet()),
                project.getId(),
                requiredSkillIds
        );
        project.setTeamSize(team.size());
        project.setTeamGrade(teamGrade);
        projectRepository.save(project);

        List<ProjectMemberInfo> members = team.values().stream()
                .map(user -> new ProjectMemberInfo(user.getId(), user.getName()))
                .toList();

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
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Project not found: " + id));

        project.setStatus(ProjectStatus.ACTIVE);
        if (project.getStartDate() == null) {
            project.setStartDate(LocalDate.now());
        }
        project.setUpdatedAt(LocalDateTime.now());

        return toProjectApprovedResponse(project, projectMemberInfo(project.getId()));
    }

    @Transactional
    public ProjectApprovedResponse updateStatus(Integer id, ProjectStatus status) {
        if (status == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project status is required");
        }
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Project not found: " + id));

        project.setStatus(status);
        if (status == ProjectStatus.ACTIVE && project.getStartDate() == null) {
            project.setStartDate(LocalDate.now());
        }
        if ((status == ProjectStatus.COMPLETED || status == ProjectStatus.CANCELLED)
                && project.getEndDate() == null) {
            project.setEndDate(LocalDate.now());
        }
        project.setUpdatedAt(LocalDateTime.now());
        projectRepository.save(project);

        return toProjectApprovedResponse(project, projectMemberInfo(project.getId()));
    }

    @Transactional
    public ProjectApprovedResponse updateDates(Integer id, LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && endDate.isBefore(startDate)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Project end date cannot be before start date");
        }
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Project not found: " + id));

        project.setStartDate(startDate);
        project.setEndDate(endDate);
        project.setUpdatedAt(LocalDateTime.now());
        projectRepository.save(project);

        return toProjectApprovedResponse(project, projectMemberInfo(project.getId()));
    }

    @Transactional(readOnly = true)
    public ProjectApprovedResponse getProjectById(Integer id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Project not found: " + id));

        return toProjectApprovedResponse(project, projectMemberInfo(project.getId()));
    }

    @Transactional(readOnly = true)
    public List<ProjectApprovedListResponse> getAllProjects() {
        return buildAllProjects();
    }

    @Transactional
    public List<ProjectApprovedListResponse> getAllProjectsWithoutReadOnly() {
        return buildAllProjects();
    }

    private List<ProjectApprovedListResponse> buildAllProjects() {
        List<Project> projects = projectRepository.findAll();
        if (projects.isEmpty()) {
            return List.of();
        }

        List<ProjectMember> allMembers = projectMemberRepository.findAllByProjectIn(projects);
        Map<Integer, List<ProjectMember>> membersByProject = allMembers.stream()
                .collect(Collectors.groupingBy(member -> member.getProject().getId()));

        return projects.stream()
                .map(project -> {
                    List<ProjectMember> members = membersByProject.getOrDefault(project.getId(), List.of());
                    return toProjectApprovedListResponse(project, members.size());
                })
                .toList();
    }

    @Transactional
    public ProjectApprovedResponse updateProject(Integer id, ProjectUpdateRequest request) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Project not found: " + id));

        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Company not found: " + request.companyId()));
        if (request.leadId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project lead is required");
        }
        User lead = userRepository.findById(request.leadId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Lead user not found: " + request.leadId()));
        ensureSameCompany(lead, company, "Lead user");

        List<ProjectMemberRequest> requestedMembers = request.members() != null
                ? request.members()
                : List.of();

        project.setCompany(company);
        project.setLead(lead);
        project.setName(request.name());
        project.setStatus(request.status() != null ? request.status() : project.getStatus());
        project.setStartDate(request.startDate());
        project.setEndDate(request.endDate());
        project.setUpdatedAt(LocalDateTime.now());

        List<ProjectMember> currentMembers = projectMemberRepository.findByProjectId(id);
        Map<Integer, ProjectMember> currentMembersMap = currentMembers.stream()
                .collect(Collectors.toMap(member -> member.getUser().getId(), member -> member));

        Set<Integer> newUserIds = requestedMembers.stream()
                .map(ProjectMemberRequest::userId)
                .filter(Objects::nonNull)
                .collect(Collectors.toCollection(LinkedHashSet::new));

        List<ProjectMember> toDelete = currentMembers.stream()
                .filter(member -> !newUserIds.contains(member.getUser().getId()))
                .toList();
        projectMemberRepository.deleteAll(toDelete);

        LocalDateTime now = LocalDateTime.now();
        List<ProjectMember> toAdd = requestedMembers.stream()
                .filter(memberRequest -> memberRequest.userId() != null
                        && !currentMembersMap.containsKey(memberRequest.userId()))
                .map(memberRequest -> {
                    User user = userRepository.findById(memberRequest.userId())
                            .orElseThrow(() -> new ResponseStatusException(
                                    HttpStatus.NOT_FOUND, "User not found: " + memberRequest.userId()));
                    ensureSameCompany(user, company, "User");

                    ProjectMember projectMember = new ProjectMember();
                    projectMember.setProject(project);
                    projectMember.setUser(user);
                    projectMember.setRole(memberRequest.role() != null
                            ? memberRequest.role().name()
                            : user.getRole().name());
                    projectMember.setIsMandatory(Boolean.TRUE.equals(memberRequest.isMandatory()));
                    projectMember.setJoinedAt(now);
                    return projectMember;
                })
                .toList();
        projectMemberRepository.saveAll(toAdd);

        project.setTeamSize(newUserIds.size());
        List<Integer> requiredSkillIds = projectRequiredSkillRepository.findByProjectId(id).stream()
                .map(requiredSkill -> requiredSkill.getSkill().getId())
                .toList();
        project.setTeamGrade(calculateTeamGrade(
                new ArrayList<>(newUserIds),
                project.getId(),
                requiredSkillIds
        ));

        return toProjectApprovedResponse(project, projectMemberInfo(project.getId()));
    }

    @Transactional(readOnly = true)
    public List<ProjectAccountResponse> getProjectsByUserId(Integer userId) {
        return projectMemberRepository.findProjectsByUserId(userId).stream()
                .map(project -> new ProjectAccountResponse(
                        project.getId(),
                        project.getName(),
                        project.getLead() != null ? project.getLead().getName() : null,
                        project.getTeamSize(),
                        project.getTeamGrade() != null ? project.getTeamGrade().doubleValue() : null,
                        project.getStartDate(),
                        project.getEndDate()))
                .toList();
    }

    @Transactional
    public void deleteProject(Integer id) {
        if (!projectRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found: " + id);
        }
        projectRequiredSkillRepository.deleteByProjectId(id);
        projectMemberRepository.deleteByProjectId(id);
        projectRepository.deleteById(id);
    }

    public BigDecimal calculateTeamGrade(List<Integer> memberIds, Integer excludeProjectId,
                                         List<Integer> requiredSkillIds) {
        List<Integer> ids = memberIds == null
                ? List.of()
                : memberIds.stream().filter(Objects::nonNull).distinct().toList();
        if (ids.isEmpty()) {
            return BigDecimal.ONE.setScale(2, RoundingMode.HALF_UP);
        }

        List<Double> memberAverageSkills = new ArrayList<>();
        Set<Integer> coveredSkills = new HashSet<>();
        for (Integer userId : ids) {
            List<UserSkill> userSkills = userSkillRepository.findByUserId(userId);
            if (userSkills == null || userSkills.isEmpty()) continue;
            int total = 0;
            for (UserSkill userSkill : userSkills) {
                total += userSkill.getLevel() != null ? userSkill.getLevel() : 0;
                if (userSkill.getSkill() != null) {
                    coveredSkills.add(userSkill.getSkill().getId());
                }
            }
            memberAverageSkills.add((double) total / userSkills.size());
        }
        double averageSkillScore = memberAverageSkills.isEmpty()
                ? 0.5
                : memberAverageSkills.stream().mapToDouble(Double::doubleValue).average().orElse(0.5) / 5.0;

        List<Integer> required = requiredSkillIds == null
                ? List.of()
                : requiredSkillIds.stream().filter(Objects::nonNull).distinct().toList();
        double coverage = 1.0;
        if (!required.isEmpty()) {
            long covered = required.stream().filter(coveredSkills::contains).count();
            coverage = (double) covered / required.size();
        }

        Map<Integer, List<Integer>> membersByProject = new HashMap<>();
        for (ProjectMember member : projectMemberRepository.findAll()) {
            if (member.getProject() == null || member.getUser() == null) continue;
            membersByProject
                    .computeIfAbsent(member.getProject().getId(), key -> new ArrayList<>())
                    .add(member.getUser().getId());
        }

        Set<Long> workedPairs = new HashSet<>();
        for (Map.Entry<Integer, List<Integer>> entry : membersByProject.entrySet()) {
            if (excludeProjectId != null && excludeProjectId.equals(entry.getKey())) continue;
            List<Integer> projectUserIds = entry.getValue().stream().distinct().toList();
            for (int i = 0; i < projectUserIds.size(); i++) {
                for (int j = i + 1; j < projectUserIds.size(); j++) {
                    workedPairs.add(pairKey(projectUserIds.get(i), projectUserIds.get(j)));
                }
            }
        }

        int familiarPairs = 0;
        for (int i = 0; i < ids.size(); i++) {
            for (int j = i + 1; j < ids.size(); j++) {
                if (workedPairs.contains(pairKey(ids.get(i), ids.get(j)))) familiarPairs++;
            }
        }
        double totalPairs = ids.size() * (ids.size() - 1) / 2.0;
        double synergy = ids.size() > 1 ? familiarPairs / Math.max(1.0, totalPairs) : 0.6;

        double raw = 1.0 + 9.0 * (0.40 * averageSkillScore + 0.35 * coverage + 0.25 * synergy);
        double clamped = Math.max(1.0, Math.min(10.0, raw));
        return BigDecimal.valueOf(clamped).setScale(2, RoundingMode.HALF_UP);
    }

    private List<Integer> saveRequiredSkills(Project project, List<ProjectRequiredSkillRequest> requests,
                                             Company company) {
        if (requests == null || requests.isEmpty()) {
            return List.of();
        }

        Map<Integer, Integer> minLevelBySkill = new LinkedHashMap<>();
        Map<Integer, Skill> skillsById = new HashMap<>();
        for (ProjectRequiredSkillRequest request : requests) {
            if (request == null || request.skillId() == null) continue;
            Skill skill = skillRepository.findById(request.skillId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Skill not found: " + request.skillId()));
            if (skill.getCompany() != null && !skill.getCompany().getId().equals(company.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Skill and project must belong to the same company");
            }
            int minLevel = request.minLevel() != null
                    ? Math.max(1, Math.min(5, request.minLevel()))
                    : 1;
            minLevelBySkill.merge(skill.getId(), minLevel, Math::max);
            skillsById.put(skill.getId(), skill);
        }

        List<ProjectRequiredSkill> rows = minLevelBySkill.entrySet().stream()
                .map(entry -> new ProjectRequiredSkill(
                        project,
                        skillsById.get(entry.getKey()),
                        entry.getValue()
                ))
                .toList();
        projectRequiredSkillRepository.saveAll(rows);
        return new ArrayList<>(minLevelBySkill.keySet());
    }

    private List<ProjectMemberInfo> projectMemberInfo(Integer projectId) {
        return projectMemberRepository.findByProjectId(projectId).stream()
                .map(member -> new ProjectMemberInfo(
                        member.getUser().getId(),
                        member.getUser().getName()))
                .toList();
    }

    private void ensureSameCompany(User user, Company company, String subject) {
        if (user.getCompany() == null || !user.getCompany().getId().equals(company.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    subject + " and project must belong to the same company");
        }
    }

    private long pairKey(int first, int second) {
        int low = Math.min(first, second);
        int high = Math.max(first, second);
        return ((long) low << 32) | (high & 0xffffffffL);
    }

    private ProjectApprovedResponse toProjectApprovedResponse(Project project, List<ProjectMemberInfo> members) {
        return new ProjectApprovedResponse(
                project.getId(),
                project.getName(),
                project.getCompany().getId(),
                project.getLead() != null ? project.getLead().getId() : null,
                project.getLead() != null ? project.getLead().getName() : "Не назначен",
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
                project.getCompany().getId(),
                project.getName(),
                project.getLead() != null ? project.getLead().getName() : "Не назначен",
                teamSize,
                project.getTeamGrade(),
                project.getStartDate(),
                project.getEndDate(),
                project.getStatus()
        );
    }
}
