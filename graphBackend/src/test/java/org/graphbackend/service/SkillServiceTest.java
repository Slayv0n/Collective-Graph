package org.graphbackend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.graphbackend.dto.request.SkillCreateRequest;
import org.graphbackend.dto.request.SkillUpdateRequest;
import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.dto.response.SkillResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Skill;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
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

    @Test
    @DisplayName("getAll и getAllWithoutReadOnly возвращают одинаковый справочник")
    void getAll_optimizedAndBaselineAreEquivalent() {
        Skill java = new Skill();
        java.setId(1);
        java.setName("Java");
        Skill react = new Skill();
        react.setId(2);
        react.setName("React");
        when(skillRepository.findAll()).thenReturn(List.of(java, react));

        List<SkillResponse> optimized = skillService.getAll();
        List<SkillResponse> baseline = skillService.getAllWithoutReadOnly();

        assertThat(optimized).extracting(SkillResponse::name).containsExactly("Java", "React");
        assertThat(baseline).isEqualTo(optimized);
        verify(skillRepository, times(2)).findAll();
    }

    @Test
    @DisplayName("create: навык создаётся и привязывается к компании")
    void create_success() {
        Company company = new Company("Test");
        company.setId(3);
        when(skillRepository.existsByName("Kotlin")).thenReturn(false);
        when(companyRepository.findById(3)).thenReturn(Optional.of(company));
        when(skillRepository.save(any(Skill.class))).thenAnswer(invocation -> {
            Skill saved = invocation.getArgument(0);
            saved.setId(10);
            return saved;
        });

        SkillResponse response = skillService.create(new SkillCreateRequest("Kotlin", 3));

        assertThat(response.id()).isEqualTo(10);
        assertThat(response.name()).isEqualTo("Kotlin");
        assertThat(response.companyId()).isEqualTo(3);
        verify(skillRepository).save(any(Skill.class));
    }

    @Test
    @DisplayName("create: дубликат названия — CONFLICT")
    void create_conflict() {
        when(skillRepository.existsByName("Java")).thenReturn(true);

        assertThatThrownBy(() -> skillService.create(new SkillCreateRequest("Java", 1)))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.CONFLICT);
        verify(skillRepository, never()).save(any());
    }

    @Test
    @DisplayName("getById: навык не найден — NOT_FOUND")
    void getById_notFound() {
        when(skillRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> skillService.getById(99))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND);
    }

    @Test
    @DisplayName("update: меняет название и компанию навыка")
    void update_success() {
        Skill skill = new Skill();
        skill.setId(1);
        skill.setName("Old");
        Company company = new Company("New Company");
        company.setId(2);
        when(skillRepository.findById(1)).thenReturn(Optional.of(skill));
        when(skillRepository.existsByName("New")).thenReturn(false);
        when(companyRepository.findById(2)).thenReturn(Optional.of(company));
        when(skillRepository.save(skill)).thenReturn(skill);

        SkillResponse response = skillService.update(1, new SkillUpdateRequest("New", 2));

        assertThat(response.name()).isEqualTo("New");
        assertThat(response.companyId()).isEqualTo(2);
        assertThat(skill.getName()).isEqualTo("New");
    }

    @Test
    @DisplayName("delete: отсутствующий навык — NOT_FOUND")
    void delete_notFound() {
        when(skillRepository.existsById(55)).thenReturn(false);

        assertThatThrownBy(() -> skillService.delete(55))
                .isInstanceOf(ResponseStatusException.class)
                .matches(ex -> ((ResponseStatusException) ex).getStatusCode() == HttpStatus.NOT_FOUND);
        verify(skillRepository, never()).deleteById(any());
    }
}
