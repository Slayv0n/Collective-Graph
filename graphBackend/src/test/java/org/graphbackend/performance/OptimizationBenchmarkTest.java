package org.graphbackend.performance;

import org.graphbackend.dto.request.ProjectCreateRequest;
import org.graphbackend.entities.Company;
import org.graphbackend.entities.Department;
import org.graphbackend.entities.Project;
import org.graphbackend.entities.ProjectMember;
import org.graphbackend.entities.Skill;
import org.graphbackend.entities.User;
import org.graphbackend.entities.UserSkill;
import org.graphbackend.enums.Role;
import org.graphbackend.repository.CompanyRepository;
import org.graphbackend.repository.DepartmentRepository;
import org.graphbackend.repository.ProjectMemberRepository;
import org.graphbackend.repository.ProjectRepository;
import org.graphbackend.repository.SkillRepository;
import org.graphbackend.repository.UserRepository;
import org.graphbackend.repository.UserSkillRepository;
import org.graphbackend.service.DepartmentService;
import org.graphbackend.service.GraphSnapshotService;
import org.graphbackend.service.ProjectService;
import org.graphbackend.service.SkillService;
import org.graphbackend.service.UserService;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(properties = "spring.flyway.validate-on-migrate=false")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class OptimizationBenchmarkTest {

    @Autowired private DepartmentService departmentService;
    @Autowired private UserService userService;
    @Autowired private ProjectService projectService;
    @Autowired private SkillService skillService;
    @Autowired private GraphSnapshotService graphSnapshotService;
    @Autowired private CompanyRepository companyRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private UserSkillRepository userSkillRepository;
    @Autowired private ProjectRepository projectRepository;
    @Autowired private ProjectMemberRepository projectMemberRepository;

    private Integer companyId;
    private Company company;
    private final List<Department> departments = new ArrayList<>();
    private final List<User> users = new ArrayList<>();
    private final List<Skill> skills = new ArrayList<>();
    private final List<UserSkill> userSkills = new ArrayList<>();
    private final List<Project> projects = new ArrayList<>();
    private final List<ProjectMember> projectMembers = new ArrayList<>();

    @BeforeAll
    void prepareData() {
        String suffix = String.valueOf(System.nanoTime());
        company = new Company("Optimization Benchmark " + suffix);
        company = companyRepository.save(company);
        companyId = company.getId();

        for (int i = 1; i <= 20; i++) {
            Department department = new Department();
            department.setName("Отдел замера №" + i);
            department.setCompany(company);
            departments.add(departmentRepository.save(department));
        }

        LocalDateTime now = LocalDateTime.now();
        for (int i = 1; i <= 500; i++) {
            Department department = departments.get(i % departments.size());
            User user = new User(
                    company,
                    department,
                    "Сотрудник замера " + i,
                    "benchmark-" + suffix + "-" + i + "@test.local",
                    "dummy-hash",
                    Role.EMPLOYEE,
                    now,
                    now,
                    "Должность " + (i % 10)
            );
            users.add(userRepository.save(user));
        }

        for (int i = 0; i < 60; i++) {
            Skill skill = new Skill();
            skill.setCompany(company);
            skill.setName("Навык замера " + i);
            skills.add(skillRepository.save(skill));
        }

        for (int i = 0; i < users.size(); i++) {
            for (int j = 0; j < 2; j++) {
                UserSkill userSkill = new UserSkill();
                userSkill.setUser(users.get(i));
                userSkill.setSkill(skills.get((i + j) % skills.size()));
                userSkill.setLevel(1 + (i + j) % 5);
                userSkill.setAssignedAt(now);
                userSkills.add(userSkill);
            }
        }
        userSkillRepository.saveAll(userSkills);

        for (int i = 0; i < 60; i++) {
            User lead = users.get(i % users.size());
            ProjectCreateRequest request = new ProjectCreateRequest(
                    companyId, lead.getId(), "Проект замера " + i,
                    5, 5, 35, List.of(), List.of()
            );
            Project project = new Project(company, lead, 5, BigDecimal.valueOf(7.5), request);
            projects.add(projectRepository.save(project));
        }

        for (int i = 0; i < projects.size(); i++) {
            Project project = projects.get(i);
            for (int j = 0; j < 5; j++) {
                User member = users.get((i * 3 + j * 7) % users.size());
                if (projectMembers.stream().anyMatch(pm -> pm.getProject().getId().equals(project.getId())
                        && pm.getUser().getId().equals(member.getId()))) {
                    continue;
                }
                projectMembers.add(new ProjectMember(
                        project, member, "EMPLOYEE", j == 0, now
                ));
            }
        }
        projectMemberRepository.saveAll(projectMembers);
    }

    @Test
    void measureReadOnlyAndAggregateOptimizations() throws IOException {
        BenchmarkResult departmentsBaseline = measure(
                () -> departmentService.getByCompanyIdWithoutReadOnly(companyId), 3, 8);
        BenchmarkResult departmentsOptimized = measure(
                () -> departmentService.getByCompanyId(companyId), 3, 8);

        BenchmarkResult usersBaseline = measure(
                () -> userService.getByCompanyIdWithoutReadOnly(companyId), 3, 8);
        BenchmarkResult usersOptimized = measure(
                () -> userService.getByCompanyId(companyId), 3, 8);

        BenchmarkResult projectsBaseline = measure(
                () -> projectService.getAllProjectsWithoutReadOnly(), 3, 8);
        BenchmarkResult projectsOptimized = measure(
                () -> projectService.getAllProjects(), 3, 8);

        BenchmarkResult skillsBaseline = measure(
                () -> skillService.getAllWithoutReadOnly(), 5, 15);
        BenchmarkResult skillsOptimized = measure(
                () -> skillService.getAll(), 5, 15);

        BenchmarkResult snapshot = measure(
                () -> graphSnapshotService.getSnapshot(companyId), 3, 8);

        assertThat(departmentService.getByCompanyId(companyId)).isNotEmpty();
        assertThat(graphSnapshotService.getSnapshot(companyId).users()).hasSize(500);

        String[] lines = {
                "# Замер оптимизации бэкенда CoGraph",
                "",
                "Сгенерировано тестом `OptimizationBenchmarkTest`.",
                "Набор данных: 1 компания, 20 отделов, 500 сотрудников, 60 навыков, 60 проектов.",
                "Медиана времени выполнения, миллисекунды.",
                "",
                "| Сценарий | Без readOnly | С readOnly | Изменение |",
                row("Отделы компании", departmentsBaseline, departmentsOptimized),
                row("Сотрудники компании", usersBaseline, usersOptimized),
                row("Список проектов", projectsBaseline, projectsOptimized),
                row("Справочник навыков", skillsBaseline, skillsOptimized),
                "",
                "Для маленького справочника навыков разница находится в пределах погрешности замера;",
                "эффект readOnly проявляется на выборках с большим числом сущностей.",
                "",
                "Агрегированный снимок для SPA (`GET /api/graph/snapshot`)",
                "",
                "| Метод | Медиана, мс | Среднее, мс |",
                String.format(Locale.ROOT, "| `GraphSnapshotService.getSnapshot` | %.2f | %.2f |",
                        snapshot.medianMs(), snapshot.averageMs()),
                "",
                "Снимок заменяет 4 базовых запроса и N обращений к аккаунтам/деталям проектов одним HTTP-запросом.",
                "",
        };
        Path report = Path.of("target", "performance", "backend-benchmark.md");
        Files.createDirectories(report.getParent());
        Files.write(report, Arrays.asList(lines));
        Arrays.stream(lines).forEach(System.out::println);
    }

    @AfterAll
    void cleanup() {
        if (!projectMembers.isEmpty()) projectMemberRepository.deleteAll(projectMembers);
        if (!projects.isEmpty()) projectRepository.deleteAll(projects);
        if (!userSkills.isEmpty()) userSkillRepository.deleteAll(userSkills);
        if (!users.isEmpty()) userRepository.deleteAll(users);
        if (!departments.isEmpty()) departmentRepository.deleteAll(departments);
        if (!skills.isEmpty()) skillRepository.deleteAll(skills);
        if (company != null) companyRepository.delete(company);
    }

    private String row(String label, BenchmarkResult baseline, BenchmarkResult optimized) {
        double change = baseline.medianMs() == 0
                ? 0
                : ((optimized.medianMs() - baseline.medianMs()) / baseline.medianMs()) * 100;
        return String.format(Locale.ROOT, "| %s | %.2f | %.2f | %+.1f%% |",
                label, baseline.medianMs(), optimized.medianMs(), change);
    }

    private BenchmarkResult measure(Runnable action, int warmupRuns, int measuredRuns) {
        for (int i = 0; i < warmupRuns; i++) action.run();
        double[] times = new double[measuredRuns];
        double total = 0;
        for (int i = 0; i < measuredRuns; i++) {
            long start = System.nanoTime();
            action.run();
            double ms = (System.nanoTime() - start) / 1_000_000.0;
            times[i] = ms;
            total += ms;
        }
        Arrays.sort(times);
        double median = times.length % 2 == 1
                ? times[times.length / 2]
                : (times[times.length / 2 - 1] + times[times.length / 2]) / 2.0;
        return new BenchmarkResult(median, total / measuredRuns);
    }

    private record BenchmarkResult(double medianMs, double averageMs) {
    }
}
