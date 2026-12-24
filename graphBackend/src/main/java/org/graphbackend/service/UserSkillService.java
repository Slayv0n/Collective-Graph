package org.graphbackend.service;

import lombok.RequiredArgsConstructor;
import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.entities.Skill;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.entities.UserSkillId;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class UserSkillService {

    private final UserRepository userRepository;
    private final SkillRepository skillRepository;
    private final UserSkillRepository userSkillRepository;

    @Transactional
    public SkillAccountResponse assignSkill(Integer userId, Integer skillId, Integer level) {
        if (level == null || level < 1 || level > 5) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Skill level must be between 1 and 5");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found: " + userId));
        Skill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Skill not found: " + skillId));

        if (skill.getCompany() != null && user.getCompany() != null
                && !skill.getCompany().getId().equals(user.getCompany().getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Skill and user must belong to the same company");
        }

        UserSkillId id = new UserSkillId(userId, skillId);
        UserSkill userSkill = userSkillRepository.findById(id).orElseGet(() -> {
            UserSkill created = new UserSkill();
            created.setUser(user);
            created.setSkill(skill);
            created.setAssignedAt(LocalDateTime.now());
            return created;
        });
        userSkill.setLevel(level);
        userSkillRepository.save(userSkill);

        return new SkillAccountResponse(skill.getId(), skill.getName(), level);
    }

    @Transactional
    public void unassignSkill(Integer userId, Integer skillId) {
        if (!userRepository.existsById(userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found: " + userId);
        }
        if (!skillRepository.existsById(skillId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Skill not found: " + skillId);
        }
        UserSkillId id = new UserSkillId(userId, skillId);
        if (!userSkillRepository.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Skill is not assigned to user");
        }
        userSkillRepository.deleteById(id);
    }
}
