package org.graphbackend.repository;

import jakarta.validation.constraints.NotBlank;
import org.graphbackend.entities.Skill;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SkillRepository extends JpaRepository<Skill, Integer> {
    boolean existsByName(String name);
}