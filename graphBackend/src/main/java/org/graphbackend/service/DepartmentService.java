package org.graphbackend.service;

import org.graphbackend.dto.request.DepartmentCreateRequest;
import org.graphbackend.dto.request.DepartmentUpdateRequest;
import org.graphbackend.dto.response.*;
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

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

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

        User head = userRepository.findById(request.headId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Head user not found: " + request.headId()));

        departmentRepository.findByHeadId(request.headId()).ifPresent(oldDepartment -> {
            if (!oldDepartment.getId().equals(request.headId())) {
                oldDepartment.setHead(null);
                departmentRepository.save(oldDepartment);
            }
        });

        var department = new Department(company, request.name(), head);
        Department saved = departmentRepository.save(department);

        List<User> usersToUpdate = new ArrayList<>();

        head.setDepartment(department);
        usersToUpdate.add(head);

        if (request.employersIds() != null && !request.employersIds().isEmpty()) {
            for (var employerId : request.employersIds()) {
                if (employerId.equals(request.headId())) {
                    continue;
                }

                User user = userRepository.findById(employerId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND, "User not found: " + employerId));
                user.setDepartment(department);
                usersToUpdate.add(user);
            }
        }
        userRepository.saveAll(usersToUpdate);

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public DepartmentDetailResponse getById(Integer id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found: " + id));

        List<DepartmentUserResponse> employers = userRepository.findByDepartmentId(id).stream()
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
                department.getHead().getId(),
                employers
        );
    }

    @Transactional
    public List<DepartmentListResponse> getByCompanyIdWithoutReadOnly(Integer companyId) {
        var departments = departmentRepository.findByCompanyId(companyId);

        return departments.stream()
                .map(department -> {
                    var employers = userRepository.findByDepartmentId(department.getId());

                    return toListResponse(department, employers);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DepartmentListResponse> getByCompanyId(Integer companyId) {
        var departments = departmentRepository.findByCompanyId(companyId);

        return departments.stream()
                .map(department -> {
                    var employers = userRepository.findByDepartmentId(department.getId());

                    return toListResponse(department, employers);
                })
                .toList();
    }

    @Transactional
    public DepartmentResponse update(Integer id, DepartmentUpdateRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found: " + id));

        departmentRepository.findByNameAndCompanyId(request.name(), department.getCompany().getId())
                .ifPresent(existing -> {
                    if (!existing.getId().equals(department.getId())) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Department with name '" + request.name() + "' already exists in this company"
                        );
                    }
                });

        User head = userRepository.findById(request.headId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Head user not found: " + request.headId()));

        departmentRepository.findByHeadId(request.headId()).ifPresent(oldDepartment -> {
            if (!oldDepartment.getId().equals(department.getId())) {
                oldDepartment.setHead(null);
            }
        });

        department.setName(request.name());
        department.setHead(head);

        head.setDepartment(department);
        userRepository.save(head);

        if (request.employersIds() != null) {
            Set<Integer> newEmployeeIds = new HashSet<>(request.employersIds());

            Set<User> currentEmployees = new HashSet<>(userRepository.findByDepartmentId(department.getId()));
            Set<Integer> currentEmployeeIds = currentEmployees.stream()
                    .map(User::getId)
                    .collect(Collectors.toSet());

            for (User employee : currentEmployees) {
                if (!newEmployeeIds.contains(employee.getId())) {
                    employee.setDepartment(null);
                }
            }

            Set<Integer> idsToAdd = newEmployeeIds.stream()
                    .filter(eid -> !currentEmployeeIds.contains(eid))
                    .collect(Collectors.toSet());

            if (!idsToAdd.isEmpty()) {
                List<User> newEmployees = userRepository.findAllById(idsToAdd);

                if (newEmployees.size() != idsToAdd.size()) {
                    Set<Integer> foundIds = newEmployees.stream().map(User::getId).collect(Collectors.toSet());
                    idsToAdd.removeAll(foundIds);
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Employees not found: " + idsToAdd);
                }

                for (User emp : newEmployees) {
                    emp.setDepartment(department);
                }
            }
        }

        return toResponse(department);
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

    private DepartmentListResponse toListResponse(Department department, List<User> employers) {
        List<UserDepartmentResponse> finalEmployers = new ArrayList<>();

        Integer headId = department.getHead() != null ? department.getHead().getId() : 0;

        if (department.getHead() != null) {
            User head = department.getHead();
            finalEmployers.add(new UserDepartmentResponse(
                    head.getId(),
                    head.getName(),
                    head.getEmail(),
                    head.getPosition() != null ? head.getPosition() : "Руководитель отдела"
            ));
        }

        List<UserDepartmentResponse> otherEmployees = employers.stream()
                .filter(emp -> !emp.getId().equals(headId))
                .map(emp -> new UserDepartmentResponse(
                        emp.getId(),
                        emp.getName(),
                        emp.getEmail(),
                        emp.getPosition()
                ))
                .toList();

        finalEmployers.addAll(otherEmployees);

        String headNameStr = department.getHead() != null ? department.getHead().getName() : "Не назначен";

        return new DepartmentListResponse(
                department.getId(),
                department.getName(),
                department.getCompany().getId(),
                headNameStr,
                headId,
                finalEmployers.size(),
                5d,
                finalEmployers
        );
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