package org.graphbackend.repository;

import org.graphbackend.entities.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DepartmentRepository extends JpaRepository<Department, Integer> {
    List<Department> findByCompanyId(Integer companyId);

    Optional<Department> findByName(String name);
    boolean existsByName(String name);

    Optional<Department> findByNameAndCompanyId(String name, Integer companyId);
    boolean existsByNameAndCompanyId(String name, Integer companyId);

    Optional<Department> findByHeadId(Integer headId);
}