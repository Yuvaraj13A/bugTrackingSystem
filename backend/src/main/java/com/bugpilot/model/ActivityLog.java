package com.bugpilot.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "activity_logs")
public class ActivityLog {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "issue_id")
  private Long issueId;

  @Column(name = "project_id")
  private Long projectId;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "actor_id", nullable = false)
  private User actor;

  @Column(name = "action_type", nullable = false, length = 60)
  private String actionType;

  @Column(nullable = false, length = 320)
  private String summary;

  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  public Long getId() { return id; }
  public Long getIssueId() { return issueId; }
  public void setIssueId(Long issueId) { this.issueId = issueId; }
  public Long getProjectId() { return projectId; }
  public void setProjectId(Long projectId) { this.projectId = projectId; }
  public User getActor() { return actor; }
  public void setActor(User actor) { this.actor = actor; }
  public String getActionType() { return actionType; }
  public void setActionType(String actionType) { this.actionType = actionType; }
  public String getSummary() { return summary; }
  public void setSummary(String summary) { this.summary = summary; }
  public Instant getCreatedAt() { return createdAt; }
}
