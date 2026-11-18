package org.graphbackend.entities;

import java.io.Serializable;
import java.util.Objects;

public class ProjectRequiredSkillId implements Serializable {

    private Integer project;
    private Integer skill;

    public ProjectRequiredSkillId() {
    }

    public ProjectRequiredSkillId(Integer project, Integer skill) {
        this.project = project;
        this.skill = skill;
    }

    public Integer getProject() {
        return project;
    }

    public void setProject(Integer project) {
        this.project = project;
    }

    public Integer getSkill() {
        return skill;
    }

    public void setSkill(Integer skill) {
        this.skill = skill;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ProjectRequiredSkillId that)) return false;
        return Objects.equals(project, that.project) && Objects.equals(skill, that.skill);
    }

    @Override
    public int hashCode() {
        return Objects.hash(project, skill);
    }
}
