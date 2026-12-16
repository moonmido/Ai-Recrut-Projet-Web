package com.airecruit.candidateservice.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "candidate_skills")
public class Skill extends ProfileItem {
    private String skill;
    private String level;
    public String getSkill() { return skill; }
    public void setSkill(String skill) { this.skill = skill; }
    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
}
