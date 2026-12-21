package org.graphbackend.service;

import org.graphbackend.dto.request.ProjectRequiredSkillRequest;
import org.graphbackend.dto.response.ProjectRequiredSkillResponse;
import lombok.RequiredArgsConstructor;
import org.graphbackend.entities.ProjectRequiredSkill;
import org.graphbackend.repository.ProjectRepository;
import org.graphbackend.repository.ProjectRequiredSkillRepository;
import org.graphbackend.repository.SkillRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectRequiredSkillService {

    private final ProjectRequiredSkillRepository projectRequiredSkillRepository;
    private final ProjectRepository projectRepository;
    private final SkillRepository skillRepository;

    @Transactional
    public List<ProjectRequiredSkillResponse> createRequiredSkills(Integer projectId,
                                                                   List<ProjectRequiredSkillRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            return List.of();
        }

        var project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Project not found: " + projectId));

        List<ProjectRequiredSkill> skills = requests.stream().map(request -> {
            var skill = skillRepository.findById(request.skillId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Skill not found: " + request.skillId()));

            if (projectRequiredSkillRepository.existsByProjectIdAndSkillId(projectId, skill.getId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Skill already required for project: " + request.skillId());
            }

            var requiredSkill = new ProjectRequiredSkill();
            requiredSkill.setProject(project);
            requiredSkill.setSkill(skill);
            requiredSkill.setMinLevel(request.minLevel() != null ? request.minLevel() : 1);
            return requiredSkill;
        }).toList();

        var saved = projectRequiredSkillRepository.saveAll(skills);
        return saved.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ProjectRequiredSkillResponse> getRequiredSkills(Integer projectId) {
        return projectRequiredSkillRepository.findByProjectId(projectId).stream()
                .map(this::toResponse)
                .toList();
    }

    private ProjectRequiredSkillResponse toResponse(ProjectRequiredSkill requiredSkill) {
        return new ProjectRequiredSkillResponse(
                requiredSkill.getSkill().getId(),
                requiredSkill.getMinLevel()
        );
    }
}