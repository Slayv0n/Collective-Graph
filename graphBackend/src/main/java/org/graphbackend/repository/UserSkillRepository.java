package org.graphbackend.repository;

import org.graphbackend.entities.UserSkill;
import org.graphbackend.entities.UserSkillId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserSkillRepository extends JpaRepository<UserSkill, UserSkillId> {
    List<UserSkill> findByUserId(Integer userId);
}