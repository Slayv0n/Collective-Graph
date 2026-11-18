package org.graphbackend.entities;

import java.io.Serializable;
import java.util.Objects;

public class UserSkillId implements Serializable {

    private Integer user;
    private Integer skill;

    public UserSkillId() {
    }

    public UserSkillId(Integer user, Integer skill) {
        this.user = user;
        this.skill = skill;
    }

    public Integer getUser() {
        return user;
    }

    public void setUser(Integer user) {
        this.user = user;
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
        if (!(o instanceof UserSkillId that)) return false;
        return Objects.equals(user, that.user) && Objects.equals(skill, that.skill);
    }

    @Override
    public int hashCode() {
        return Objects.hash(user, skill);
    }
}
