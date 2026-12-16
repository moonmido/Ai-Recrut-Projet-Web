package com.airecruit.candidateservice.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "candidate_certifications")
public class Certification extends ProfileItem {
    private String name;
    private String issuer;
    @jakarta.persistence.Column(name = "issue_year") private String issueYear;
    private String url;
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getIssuer() { return issuer; }
    public void setIssuer(String issuer) { this.issuer = issuer; }
    public String getIssueYear() { return issueYear; }
    public void setIssueYear(String issueYear) { this.issueYear = issueYear; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
}
