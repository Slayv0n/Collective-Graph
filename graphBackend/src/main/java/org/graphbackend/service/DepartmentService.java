package org.graphbackend.service;

import org.graphbackend.dto.request.DepartmentCreateRequest;
import org.graphbackend.dto.request.DepartmentUpdateRequest;
import org.graphbackend.dto.response.DepartmentDetailResponse;
import org.graphbackend.dto.response.DepartmentListResponse;
import org.graphbackend.dto.response.DepartmentResponse;
import org.graphbackend.dto.response.DepartmentUserResponse;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.User;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;

    public DepartmentService(DepartmentRepository departmentRepository,
                             CompanyRepository companyRepository,
                             UserRepository userRepository) {
        this.departmentRepository = departmentRepository;
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public DepartmentResponse create(DepartmentCreateRequest request) {
        Company company = companyRepository.findById(request.companyId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Company not found: " + request.companyId()));

        if (departmentRepository.existsByNameAndCompanyId(request.name(), company.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Department with name '" + request.name() + "' already exists in this company");
        }

        Department department = new Department();
        department.setCompany(company);
        department.setName(request.name());

        if (request.headId() != null) {
            User head = userRepository.findById(request.headId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Head user not found: " + request.headId()));
            department.setHead(head);
        }

        Department saved = departmentRepository.save(department);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public DepartmentDetailResponse getById(Integer id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found: " + id));

        List<DepartmentUserResponse> employees = userRepository.findByDepartmentId(id).stream()
                .map(user -> new DepartmentUserResponse(
                        user.getId(),
                        user.getName(),
                        user.getPosition()
                ))
                .toList();

        return new DepartmentDetailResponse(
                department.getId(),
                department.getName(),
                department.getCompany() == null ? null : department.getCompany().getId(),
                headName(department.getHead()),
                employees
        );
    }

    @Transactional(readOnly = true)
    public List<DepartmentListResponse> getAll() {
        return departmentRepository.findAll().stream()
                .map(department -> {
                    Long employeeCount = userRepository.countByDepartmentId(department.getId());
                    return new DepartmentListResponse(
                            department.getId(),
                            department.getName(),
                            department.getCompany() == null ? null : department.getCompany().getId(),
                            headName(department.getHead()),
                            employeeCount
                    );
                })
                .toList();
    }

    @Transactional
    public DepartmentResponse update(Integer id, DepartmentUpdateRequest dto) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found: " + id));

        Company company = companyRepository.findById(dto.companyId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Company not found: " + dto.companyId()));

        if (!dto.name().equals(department.getName())
                && departmentRepository.existsByNameAndCompanyId(dto.name(), company.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Department with name '" + dto.name() + "' already exists in this company");
        }

        department.setName(dto.name());
        department.setCompany(company);

        if (dto.headId() != null) {
            User head = userRepository.findById(dto.headId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Head user not found: " + dto.headId()));
            department.setHead(head);
        } else {
            department.setHead(null);
        }

        Department saved = departmentRepository.save(department);
        return toResponse(saved);
    }

    @Transactional
    public void delete(Integer id) {
        if (!departmentRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found: " + id);
        }
        departmentRepository.deleteById(id);
    }

    @Transactional
    public DepartmentDetailResponse bindUser(Integer departmentId, Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found: " + userId));

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found: " + departmentId));

        if (!user.getCompany().getId().equals(department.getCompany().getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "User and department must belong to the same company. User company: " + user.getCompany().getId()
                            + ", department company: " + department.getCompany().getId()
            );
        }

        user.setDepartment(department);
        userRepository.save(user);

        return getById(departmentId);
    }

    private DepartmentResponse toResponse(Department department) {
        return new DepartmentResponse(
                department.getId(),
                department.getName(),
                department.getCompany() == null ? null : department.getCompany().getId(),
                headName(department.getHead())
        );
    }

    private String headName(User head) {
        if (head == null) {
            return null;
        }
        String name = head.getName() == null ? "" : head.getName();
        return name.isEmpty() ? null : name;
    }
}