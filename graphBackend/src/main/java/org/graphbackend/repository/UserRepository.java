package org.graphbackend.repository;

import org.graphbackend.entities.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Integer> {

    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    Long countByDepartmentId(Integer departmentId);
    List<User> findByDepartmentId(Integer departmentId);

    List<User> findByCompanyId(Integer companyId);

    boolean existsByCompanyIdAndName(Integer companyId, String name);
}