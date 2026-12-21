package org.graphbackend.entities;

import java.io.Serializable;
import java.util.Objects;

public class ProjectMemberId implements Serializable {

    private Integer project;
    private Integer user;

    public ProjectMemberId() {
    }

    public ProjectMemberId(Integer project, Integer user) {
        this.project = project;
        this.user = user;
    }

    public Integer getProject() {
        return project;
    }

    public void setProject(Integer project) {
        this.project = project;
    }

    public Integer getUser() {
        return user;
    }

    public void setUser(Integer user) {
        this.user = user;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ProjectMemberId that)) return false;
        return Objects.equals(project, that.project) && Objects.equals(user, that.user);
    }

    @Override
    public int hashCode() {
        return Objects.hash(project, user);
    }
}
