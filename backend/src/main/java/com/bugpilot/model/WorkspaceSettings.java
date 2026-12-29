package com.bugpilot.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "workspace_settings")
public class WorkspaceSettings {
  @Id
  private Long id = 1L;

  @Column(name = "workspace_name", nullable = false, length = 120)
  private String workspaceName = "Northstar Engineering";

  @Column(name = "workspace_slug", nullable = false, length = 120)
  private String workspaceSlug = "northstar-engineering";

  @Column(name = "default_issue_type", nullable = false, length = 30)
  private String defaultIssueType = "Bug";

  @Column(name = "default_priority", nullable = false, length = 30)
  private String defaultPriority = "Medium";

  @Column(name = "default_severity", nullable = false, length = 30)
  private String defaultSeverity = "Major";

  @Column(name = "default_assignee_rule", nullable = false, length = 40)
  private String defaultAssigneeRule = "Project Owner";

  @Column(name = "issue_key_prefix", nullable = false, length = 16)
  private String issueKeyPrefix = "BUG";

  @Column(name = "require_repro_steps", nullable = false)
  private boolean requireReproSteps = false;

  @Column(name = "auto_close_days", nullable = false)
  private int autoCloseDays = 14;

  @Column(name = "workflow_statuses", nullable = false, columnDefinition = "TEXT")
  private String workflowStatuses = "[\"Open\",\"In Progress\",\"In Review\",\"Resolved\",\"Closed\",\"Reopened\"]";

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public String getWorkspaceName() { return workspaceName; }
  public void setWorkspaceName(String workspaceName) { this.workspaceName = workspaceName; }
  public String getWorkspaceSlug() { return workspaceSlug; }
  public void setWorkspaceSlug(String workspaceSlug) { this.workspaceSlug = workspaceSlug; }
  public String getDefaultIssueType() { return defaultIssueType; }
  public void setDefaultIssueType(String defaultIssueType) { this.defaultIssueType = defaultIssueType; }
  public String getDefaultPriority() { return defaultPriority; }
  public void setDefaultPriority(String defaultPriority) { this.defaultPriority = defaultPriority; }
  public String getDefaultSeverity() { return defaultSeverity; }
  public void setDefaultSeverity(String defaultSeverity) { this.defaultSeverity = defaultSeverity; }
  public String getDefaultAssigneeRule() { return defaultAssigneeRule; }
  public void setDefaultAssigneeRule(String defaultAssigneeRule) { this.defaultAssigneeRule = defaultAssigneeRule; }
  public String getIssueKeyPrefix() { return issueKeyPrefix; }
  public void setIssueKeyPrefix(String issueKeyPrefix) { this.issueKeyPrefix = issueKeyPrefix; }
  public boolean isRequireReproSteps() { return requireReproSteps; }
  public void setRequireReproSteps(boolean requireReproSteps) { this.requireReproSteps = requireReproSteps; }
  public int getAutoCloseDays() { return autoCloseDays; }
  public void setAutoCloseDays(int autoCloseDays) { this.autoCloseDays = autoCloseDays; }
  public String getWorkflowStatuses() { return workflowStatuses; }
  public void setWorkflowStatuses(String workflowStatuses) { this.workflowStatuses = workflowStatuses; }
  public Instant getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
