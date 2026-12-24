package org.graphbackend.performance;

import org.graphbackend.entities.Company;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.User;
import org.graphbackend.enums.Role;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.service.DepartmentService;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@SpringBootTest(properties = "spring.flyway.validate-on-migrate=false")
@TestInstance(TestInstance.Lifecycle.PER_CLASS) // Позволяет @BeforeAll быть нестатическим
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
public class PerformanceTest {

    // ✅ ИСПРАВЛЕНИЕ: Используем @Autowired на полях вместо конструктора
    @Autowired
    private DepartmentService departmentService;

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private UserRepository userRepository;

    private Integer testCompanyId;

    @BeforeAll
    void setupTestData() {
        // Используем конструктор, который сам проставляет createdAt = LocalDateTime.now()
        Company company = new Company("Test Company for Performance");
        company = companyRepository.save(company);
        testCompanyId = company.getId();

        List<Department> departments = new ArrayList<>();
        for (int i = 1; i <= 20; i++) {
            Department dept = new Department();
            dept.setName("Отдел №" + i);
            dept.setCompany(company);
            departments.add(departmentRepository.save(dept));
        }

        for (int i = 1; i <= 500; i++) {
            User user = new User();
            user.setName("Сотрудник " + i);
            user.setEmail("employee" + i + "@test.com");
            user.setHashPassword("dummy_password_hash");
            user.setRole(Role.EMPLOYEE);
            user.setPosition("Должность " + (i % 10));
            user.setCompany(company);
            user.setDepartment(departments.get(i % departments.size()));
            user.setCreatedAt(LocalDateTime.now());
            user.setUpdatedAt(LocalDateTime.now());
            userRepository.save(user);
        }

        for (Department dept : departments) {
            User head = userRepository.findAll().stream()
                    .filter(u -> u.getDepartment() != null && u.getDepartment().getId().equals(dept.getId()))
                    .findFirst().orElse(null);
            if (head != null) {
                dept.setHead(head);
                departmentRepository.save(dept);
            }
        }

        System.out.println("Тестовые данные успешно загружены: 1 компания, 20 отделов, 500 сотрудников");
    }

    @Test
    @Order(1)
    @DisplayName("Замер производительности БЕЗ readOnly")
    void measureWithoutReadOnly() {
        int warmupIterations = 10;
        int measureIterations = 20;
        long totalTime = 0;

        System.out.println("\n=== readOnly=false ===");

        for (int i = 0; i < warmupIterations; i++) {
            departmentService.getByCompanyIdWithoutReadOnly(testCompanyId);
        }

        for (int i = 0; i < measureIterations; i++) {
            long start = System.nanoTime();
            var result = departmentService.getByCompanyIdWithoutReadOnly(testCompanyId);
            long end = System.nanoTime();

            long durationMs = (end - start) / 1_000_000;
            totalTime += durationMs;

            System.out.println("Проход " + (i + 1) + ": " + durationMs + " мс, найдено отделов: " + result.size());
        }

        double avgTime = (double) totalTime / measureIterations;
        System.out.println("\n📊 СРЕДНЕЕ ВРЕМЯ (БЕЗ readOnly, после прогрева): " + String.format("%.2f", avgTime) + " мс");
        System.out.println("================================\n");
    }

    @Test
    @Order(2)
    @DisplayName("Замер производительности с readOnly=true")
    void measureWithReadOnly() {
        int warmupIterations = 10;
        int measureIterations = 20;
        long totalTime = 0;

        System.out.println("\n=== readOnly=true ===");

        for (int i = 0; i < warmupIterations; i++) {
            departmentService.getByCompanyId(testCompanyId);
        }

        for (int i = 0; i < measureIterations; i++) {
            long start = System.nanoTime();
            var result = departmentService.getByCompanyId(testCompanyId);
            long end = System.nanoTime();

            long durationMs = (end - start) / 1_000_000;
            totalTime += durationMs;

            System.out.println("Проход " + (i + 1) + ": " + durationMs + " мс, найдено отделов: " + result.size());
        }

        double avgTime = (double) totalTime / measureIterations;
        System.out.println("\nСРЕДНЕЕ ВРЕМЯ (С readOnly, после прогрева): " + String.format("%.2f", avgTime) + " мс");
        System.out.println("================================\n");
    }

    @AfterAll
    void cleanupTestData() {
        if (testCompanyId != null) {
            System.out.println("\n🧹 Начинаем очистку тестовых данных из БД...");
            try {
                List<User> usersToDelete = userRepository.findAll().stream()
                        .filter(u -> u.getCompany().getId().equals(testCompanyId))
                        .toList();
                userRepository.deleteAll(usersToDelete);

                List<Department> deptsToDelete = departmentRepository.findAll().stream()
                        .filter(d -> d.getCompany().getId().equals(testCompanyId))
                        .toList();
                departmentRepository.deleteAll(deptsToDelete);

                companyRepository.findById(testCompanyId).ifPresent(companyRepository::delete);
            } catch (Exception e) {
                System.err.println("Ошибка при очистке БД: " + e.getMessage());
            }
        }
    }
}
