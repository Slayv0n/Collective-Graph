package org.graphbackend.service;

import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Skill;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.entities.UserSkillId;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserSkillServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private SkillRepository skillRepository;
    @Mock private UserSkillRepository userSkillRepository;

    @InjectMocks
    private UserSkillService userSkillService;

    @Test
    @DisplayName("assignSkill: новая связь сотрудник–навык создаётся с уровнем 1–5")
    void assignSkill_createsNewLink() {
        User user = user(1, 10);
        Skill skill = skill(7, 10, "Java");
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        when(skillRepository.findById(7)).thenReturn(Optional.of(skill));
        when(userSkillRepository.findById(new UserSkillId(1, 7))).thenReturn(Optional.empty());
        when(userSkillRepository.save(any(UserSkill.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SkillAccountResponse response = userSkillService.assignSkill(1, 7, 4);

        assertThat(response.id()).isEqualTo(7);
        assertThat(response.name()).isEqualTo("Java");
        assertThat(response.grade()).isEqualTo(4);
        ArgumentCaptor<UserSkill> captor = ArgumentCaptor.forClass(UserSkill.class);
        verify(userSkillRepository).save(captor.capture());
        assertThat(captor.getValue().getUser()).isSameAs(user);
        assertThat(captor.getValue().getSkill()).isSameAs(skill);
        assertThat(captor.getValue().getLevel()).isEqualTo(4);
        assertThat(captor.getValue().getAssignedAt()).isNotNull();
    }

    @Test
    @DisplayName("assignSkill: повторное назначение обновляет уровень существующей связи")
    void assignSkill_updatesExistingLink() {
        User user = user(1, 10);
        Skill skill = skill(7, 10, "Java");
        UserSkill existing = new UserSkill();
        existing.setUser(user);
        existing.setSkill(skill);
        existing.setLevel(2);
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        when(skillRepository.findById(7)).thenReturn(Optional.of(skill));
        when(userSkillRepository.findById(new UserSkillId(1, 7))).thenReturn(Optional.of(existing));
        when(userSkillRepository.save(existing)).thenReturn(existing);

        SkillAccountResponse response = userSkillService.assignSkill(1, 7, 5);

        assertThat(response.grade()).isEqualTo(5);
        assertThat(existing.getLevel()).isEqualTo(5);
        verify(userSkillRepository).save(existing);
    }

    @Test
    @DisplayName("assignSkill: навык другой компании — CONFLICT")
    void assignSkill_companyConflict() {
        when(userRepository.findById(1)).thenReturn(Optional.of(user(1, 10)));
        when(skillRepository.findById(7)).thenReturn(Optional.of(skill(7, 20, "Java")));

        assertThatThrownBy(() -> userSkillService.assignSkill(1, 7, 4))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.CONFLICT);
        verify(userSkillRepository, never()).save(any());
    }

    @Test
    @DisplayName("assignSkill: уровень вне диапазона — BAD_REQUEST")
    void assignSkill_invalidLevel() {
        assertThatThrownBy(() -> userSkillService.assignSkill(1, 7, 6))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.BAD_REQUEST);
        verify(userRepository, never()).findById(any());
    }

    @Test
    @DisplayName("unassignSkill: существующая связь удаляется")
    void unassignSkill_success() {
        when(userRepository.existsById(1)).thenReturn(true);
        when(skillRepository.existsById(7)).thenReturn(true);
        when(userSkillRepository.existsById(new UserSkillId(1, 7))).thenReturn(true);

        userSkillService.unassignSkill(1, 7);

        verify(userSkillRepository).deleteById(new UserSkillId(1, 7));
    }

    @Test
    @DisplayName("unassignSkill: навык не назначен — NOT_FOUND")
    void unassignSkill_notAssigned() {
        when(userRepository.existsById(1)).thenReturn(true);
        when(skillRepository.existsById(7)).thenReturn(true);
        when(userSkillRepository.existsById(new UserSkillId(1, 7))).thenReturn(false);

        assertThatThrownBy(() -> userSkillService.unassignSkill(1, 7))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND);
        verify(userSkillRepository, never()).deleteById(any());
    }

    private User user(int id, int companyId) {
        Company company = new Company("Company " + companyId);
        company.setId(companyId);
        User user = new User(company, "User", "user" + id + "@test.local", "Developer");
        user.setId(id);
        return user;
    }

    private Skill skill(int id, int companyId, String name) {
        Company company = new Company("Company " + companyId);
        company.setId(companyId);
        Skill skill = new Skill();
        skill.setId(id);
        skill.setName(name);
        skill.setCompany(company);
        return skill;
    }
}
