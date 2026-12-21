package org.graphbackend.entities;

import org.graphbackend.dto.request.ProjectCreateRequest;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import org.graphbackend.enums.ProjectStatus;

@Entity
@Table(name = "projects")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
@ToString(exclude = {"company", "lead"})
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lead_id")
    private User lead;

    @Column(nullable = false, length = 256)
    private String name;

    @Column(name = "team_size")
    private Integer teamSize;

    @Column(name = "team_grade")
    private BigDecimal teamGrade;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private ProjectStatus status = ProjectStatus.PLANNED;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Project(Company company,
                   User lead,
                   Integer teamSize,
                   BigDecimal teamGrade,
                   ProjectCreateRequest request) {
        this.company = company;
        this.lead = lead;
        this.name = request.name();
        this.teamSize = teamSize;
        this.teamGrade = teamGrade;
        this.startDate = LocalDate.now();
        this.endDate = null;
        this.status = ProjectStatus.NOT_ACTIVE;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }
}
