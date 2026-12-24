package org.graphbackend.service;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.graphbackend.dto.request.*;
import org.graphbackend.dto.response.AuthResponse;
import org.graphbackend.dto.response.CreateUserResponse;
import org.graphbackend.dto.response.ProjectAccountResponse;
import org.graphbackend.dto.response.SkillAccountResponse;
import org.graphbackend.dto.response.UserAccountResponse;
import org.graphbackend.dto.response.UserReadResponse;
import org.graphbackend.dto.response.UserResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@RequiredArgsConstructor
@Service
public class UserService {

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final DepartmentRepository departmentRepository;
    private final UserSkillRepository userSkillRepository;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final SkillService skillService;
    private final ProjectService projectService;

    @Transactional
    public CreateUserResponse create(UserCreateRequest request, HttpServletRequest httpRequest) {
        if (userRepository.existsByEmail(request.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
        }

        var company = new Company(request.company());

        companyRepository.save(company);

        var hashPassword = passwordEncoder.encode(request.password());

        User user = new User(request, company, hashPassword);

        User saved = userRepository.save(user);

        var authResponse = authService.login(
                new LoginRequest(request.email(),request.password()),
                httpRequest
        );

        return toCreateResponse(saved, request.company(), authResponse);
    }

    @Transactional
    public void createEmployee(EmployeeCreateListRequest request) {

        List<User> users = new ArrayList<>();

        for (var employee : request.employers()) {
            if (userRepository.existsByEmail(employee.email())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
            }

            if (userRepository.existsByCompanyIdAndName(employee.companyId(), employee.name())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "User with this name already exists");
            }

            Company company = companyRepository.findById(employee.companyId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found: " + employee.companyId()));

            Department department = null;
            if (employee.departmentId() != null) {
                department = departmentRepository.findById(employee.departmentId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "Department not found: " + employee.departmentId()));
                if (department.getCompany() == null
                        || !department.getCompany().getId().equals(company.getId())) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Department and employee must belong to the same company");
                }
            }

            User user = new User(
                    company,
                    department,
                    employee.name(),
                    employee.email(),
                    null,
                    employee.position()
            );

            users.add(user);
        }

        userRepository.saveAll(users);
    }

    @Transactional(readOnly = true)
    public UserReadResponse getById(Integer id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return toRead(user);
    }

    @Transactional(readOnly = true)
    public UserAccountResponse getAccountById(Integer id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        String departmentName = user.getDepartment() != null ? user.getDepartment().getName() : null;
        List<SkillAccountResponse> skills = skillService.getSkillsByUserId(id);
        List<ProjectAccountResponse> projects = projectService.getProjectsByUserId(id);

        return new UserAccountResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                null,
                departmentName,
                user.getPosition(),
                skills,
                projects);
    }

    @Transactional(readOnly = true)
    public List<UserReadResponse> getByCompanyId(Integer id) {
        return buildCompanyUsers(id);
    }

    @Transactional
    public List<UserReadResponse> getByCompanyIdWithoutReadOnly(Integer id) {
        return buildCompanyUsers(id);
    }

    private List<UserReadResponse> buildCompanyUsers(Integer id) {
        return userRepository.findByCompanyId(id)
                .stream().map(this::toRead).toList();
    }

    @Transactional(readOnly = true)
    public List<UserReadResponse> getAll() {
        return userRepository.findAll()
                .stream().map(this::toRead).toList();
    }

    @Transactional
    public UserResponse update(Integer id, UserUpdateRequest dto) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if (dto.name() != null) {
            user.setName(dto.name());
        }
        if (dto.email() != null && !dto.email().isBlank()) {
            if (!dto.email().equals(user.getEmail()) && userRepository.existsByEmail(dto.email())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
            }
            user.setEmail(dto.email());
        }
        if (dto.password() != null && !dto.password().isBlank()) {
            user.setHashPassword(new BCryptPasswordEncoder().encode(dto.password()));
        }
        user.setUpdatedAt(LocalDateTime.now());
        User saved = userRepository.save(user);
        Object companyValue = saved.getCompany() == null ? null : saved.getCompany().getId();
        return toResponse(saved, companyValue);
    }

    @Transactional
    public void delete(Integer id) {
        if (!userRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }
        userRepository.deleteById(id);
    }

    private UserResponse toResponse(User user, Object companyValue) {
        Company company = user.getCompany();
        Integer companyId = company == null ? null : company.getId();
        String companyName = company == null ? null : company.getName();
        return new UserResponse(
                user.getId(),
                user.getName(),
                companyValue,
                companyId,
                companyName,
                user.getEmail()
        );
    }

    private CreateUserResponse toCreateResponse(User user, Object companyValue, AuthResponse auth) {
        Company company = user.getCompany();
        Integer companyId = company == null ? null : company.getId();
        String companyName = company == null ? null : company.getName();
        return new CreateUserResponse(
                user.getId(),
                user.getName(),
                companyValue,
                companyId,
                companyName,
                user.getEmail(),
                auth.accessToken(),
                auth.refreshToken()
        );
    }

    private UserReadResponse toRead(User user) {
        List<UserSkill> userSkills = userSkillRepository.findByUserId(user.getId());
        List<String> skillNames = userSkills.stream()
                .map(us -> us.getSkill() == null ? null : us.getSkill().getName())
                .toList();
        List<Integer> skillIds = userSkills.stream()
                .map(us -> us.getSkill() == null ? null : us.getSkill().getId())
                .toList();
        String departmentName = user.getDepartment() == null ? null : user.getDepartment().getName();
        Integer departmentId = user.getDepartment() == null ? null : user.getDepartment().getId();
        return new UserReadResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                departmentName,
                departmentId,
                skillNames,
                skillIds,
                user.getRole().name(),
                user.getPosition()
        );
    }
}
