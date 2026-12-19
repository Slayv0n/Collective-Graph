package org.graphbackend.repository;

import org.graphbackend.entities.Project;
import org.graphbackend.entities.ProjectMember;
import org.graphbackend.entities.ProjectMemberId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, ProjectMemberId> {

    List<ProjectMember> findByProjectId(Integer projectId);
    boolean existsByProjectIdAndUserId(Integer projectId, Integer userId);

    @Transactional
    @Modifying
    @Query("DELETE FROM ProjectMember pm WHERE pm.project.id = ?1")
    void deleteByProjectId(Integer projectId);

    @Query("SELECT COUNT(pm) FROM ProjectMember pm WHERE pm.project.id = ?1")
    Integer countByProjectId(Integer projectId);

    List<ProjectMember> findAllByProjectIn(List<Project> projects);

    @Query("SELECT DISTINCT pm.project FROM ProjectMember pm WHERE pm.user.id = ?1")
    List<Project> findProjectsByUserId(Integer userId);
}