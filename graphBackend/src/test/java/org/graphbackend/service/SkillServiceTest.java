package org.graphbackend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserSkillRepository;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SkillServiceTest {

    @Mock
    private SkillRepository skillRepository;

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private UserSkillRepository userSkillRepository;

    @InjectMocks
    private SkillService skillService;

    @BeforeEach
    void setUp() {
    }

    @Test
    @DisplayName("getSkillsByUserId: успешное получение навыков пользователя")
    void getSkillsByUserId_success() {
        org.graphbackend.entities.Skill skill1 = new org.graphbackend.entities.Skill();
        skill1.setId(1);
        skill1.setName("Java");

        org.graphbackend.entities.Skill skill2 = new org.graphbackend.entities.Skill();
        skill2.setId(2);
        skill2.setName("Spring");

        UserSkill userSkill1 = new UserSkill();
        userSkill1.setSkill(skill1);
        userSkill1.setLevel(5);

        UserSkill userSkill2 = new UserSkill();
        userSkill2.setSkill(skill2);
        userSkill2.setLevel(4);

        when(userSkillRepository.findByUserId(1)).thenReturn(List.of(userSkill1, userSkill2));

        List<SkillAccountResponse> result = skillService.getSkillsByUserId(1);

        assertThat(result).hasSize(2);
        assertThat(result.getFirst().id()).isEqualTo(1);
        assertThat(result.getFirst().name()).isEqualTo("Java");
        assertThat(result.getFirst().grade()).isEqualTo(5);
        assertThat(result.get(1).id()).isEqualTo(2);
        assertThat(result.get(1).name()).isEqualTo("Spring");
        assertThat(result.get(1).grade()).isEqualTo(4);

        verify(userSkillRepository).findByUserId(1);
    }

    @Test
    @DisplayName("getSkillsByUserId: нет навыков — возвращается пустой список")
    void getSkillsByUserId_empty() {
        when(userSkillRepository.findByUserId(1)).thenReturn(List.of());

        List<SkillAccountResponse> result = skillService.getSkillsByUserId(1);

        assertThat(result).isNotNull();
        assertThat(result).isEmpty();

        verify(userSkillRepository).findByUserId(1);
    }
}
