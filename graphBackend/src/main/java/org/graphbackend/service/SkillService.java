package org.graphbackend.service;

import org.graphbackend.dto.request.SkillCreateRequest;
import org.graphbackend.dto.request.SkillUpdateRequest;
import org.graphbackend.dto.response.SkillResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Skill;
import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class SkillService {

    private final SkillRepository skillRepository;
    private final CompanyRepository companyRepository;
    private final UserSkillRepository userSkillRepository;

    public SkillService(SkillRepository skillRepository,
                        CompanyRepository companyRepository,
                        UserSkillRepository userSkillRepository) {
        this.skillRepository = skillRepository;
        this.companyRepository = companyRepository;
        this.userSkillRepository = userSkillRepository;
    }

    @Transactional
    public SkillResponse create(SkillCreateRequest request) {
        if (skillRepository.existsByName(request.name())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Skill with name '" + request.name() + "' already exists");
        }

        Company company = null;
        if (request.companyId() != null) {
            company = companyRepository.findById(request.companyId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Company not found: " + request.companyId()));
        }

        Skill skill = new Skill();
        skill.setName(request.name());
        skill.setCompany(company);

        Skill saved = skillRepository.save(skill);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public SkillResponse getById(Integer id) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Skill not found: " + id));
        return toResponse(skill);
    }

    @Transactional(readOnly = true)
    public List<SkillResponse> getAll() {
        return readAllSkills();
    }

    @Transactional
    public List<SkillResponse> getAllWithoutReadOnly() {
        return readAllSkills();
    }

    private List<SkillResponse> readAllSkills() {
        return skillRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SkillAccountResponse> getSkillsByUserId(Integer userId) {
        return userSkillRepository.findByUserId(userId).stream()
                .map(us -> new SkillAccountResponse(
                        us.getSkill().getId(),
                        us.getSkill().getName(),
                        us.getLevel()))
                .toList();
    }

    @Transactional
    public SkillResponse update(Integer id, SkillUpdateRequest dto) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Skill not found: " + id));

        if (dto.name() != null && !dto.name().isBlank()) {
            if (!dto.name().equals(skill.getName()) && skillRepository.existsByName(dto.name())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT, "Skill with name '" + dto.name() + "' already exists");
            }
            skill.setName(dto.name());
        }

        if (dto.companyId() != null) {
            Company company = companyRepository.findById(dto.companyId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Company not found: " + dto.companyId()));
            skill.setCompany(company);
        }

        Skill saved = skillRepository.save(skill);
        return toResponse(saved);
    }

    @Transactional
    public void delete(Integer id) {
        if (!skillRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Skill not found: " + id);
        }
        skillRepository.deleteById(id);
    }

    private SkillResponse toResponse(Skill skill) {
        Company company = skill.getCompany();
        Integer companyId = company == null ? null : company.getId();
        return new SkillResponse(
                skill.getId(),
                skill.getName(),
                companyId
        );
    }
}
