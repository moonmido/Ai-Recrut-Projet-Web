package com.airecruit.candidateservice.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "candidate_languages")
public class Language extends ProfileItem {
    private String language;
    private String proficiency;
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getProficiency() { return proficiency; }
    public void setProficiency(String proficiency) { this.proficiency = proficiency; }
}
