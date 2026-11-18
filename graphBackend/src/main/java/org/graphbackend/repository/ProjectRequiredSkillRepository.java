package org.graphbackend.repository;

import org.graphbackend.entities.ProjectRequiredSkill;
import org.graphbackend.entities.ProjectRequiredSkillId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface ProjectRequiredSkillRepository extends JpaRepository<ProjectRequiredSkill, ProjectRequiredSkillId> {
    List<ProjectRequiredSkill> findByProjectId(Integer projectId);
    boolean existsByProjectIdAndSkillId(Integer projectId, Integer skillId);

    @Transactional
    @Modifying
    @Query("DELETE FROM ProjectRequiredSkill prs WHERE prs.project.id = ?1")
    void deleteByProjectId(Integer projectId);
}