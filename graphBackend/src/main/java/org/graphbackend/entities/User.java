package org.graphbackend.entities;

import org.graphbackend.dto.request.UserCreateRequest;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;
import org.graphbackend.enums.Role;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"company", "department"})
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    @Column(nullable = false, length = 256)
    private String name;

    @Column(nullable = false, length = 256, unique = true)
    private String email;

    @Column(name = "hash_password", length = 512)
    private String hashPassword;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 64)
    private Role role = Role.EMPLOYEE;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(length = 256)
    private String position;

    public User(UserCreateRequest request, Company company, String hashPassword) {
        this(request,
                company,
                hashPassword,
                "Директор");
    }

    public User(UserCreateRequest request, Company company, String hashPassword, String position) {
        this(company,
                null,
                request.name(),
                request.email(),
                hashPassword,
                request.role(),
                LocalDateTime.now(),
                LocalDateTime.now(),
                position);
    }

    public User(Company company,
                String name,
                String email,
                String hashPassword,
                Role role,
                String position) {
        this(company,
                null,
                name,
                email,
                hashPassword,
                role,
                LocalDateTime.now(),
                LocalDateTime.now(),
                position);
    }

    public User(Company company,
                Department department,
                String name,
                String email,
                String hashPassword,
                Role role,
                LocalDateTime createdAt,
                LocalDateTime updatedAt,
                String position) {
        this.company = company;
        this.department = department;
        this.name = name;
        this.email = email;
        this.hashPassword = hashPassword;
        this.role = role;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.position = position;
    }

    public User(Company company,
                String name,
                String email,
                String position) {
        this(company,
                null,
                name,
                email,
                null,
                Role.EMPLOYEE,
                LocalDateTime.now(),
                LocalDateTime.now(),
                position);
    }

    public User(Company company,
                Department department,
                String name,
                String email,
                String hashPassword,
                String position) {
        this(company,
                department,
                name,
                email,
                hashPassword,
                Role.EMPLOYEE,
                LocalDateTime.now(),
                LocalDateTime.now(),
                position);
    }
}
