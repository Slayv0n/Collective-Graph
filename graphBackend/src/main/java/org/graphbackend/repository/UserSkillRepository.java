package org.graphbackend.repository;

import org.graphbackend.entities.UserSkill;
import org.graphbackend.entities.UserSkillId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface UserSkillRepository extends JpaRepository<UserSkill, UserSkillId> {
    List<UserSkill> findByUserId(Integer userId);

    @Query("SELECT us FROM UserSkill us JOIN FETCH us.skill WHERE us.user.id IN :userIds")
    List<UserSkill> findAllByUserIdsWithSkill(@Param("userIds") Collection<Integer> userIds);
}
