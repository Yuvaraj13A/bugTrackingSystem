package com.bugpilot.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "issues")
public class Issue {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "issue_key", nullable = false, unique = true, length = 32)
  private String issueKey;

  @Column(nullable = false, length = 220)
  private String title;

  @Column(nullable = false, columnDefinition = "TEXT")
  private String description;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "project_id", nullable = false)
  private Project project;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "module_id")
  private ProjectModule module;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "sprint_id")
  private Sprint sprint;

  @Column(name = "issue_type", nullable = false, length = 30)
  private String issueType = "Bug";

  @Column(nullable = false, length = 20)
  private String priority = "Medium";

  @Column(nullable = false, length = 20)
  private String severity = "Major";

  @Column(nullable = false, length = 30)
  private String status = "Open";

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "assignee_id")
  private User assignee;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "reporter_id", nullable = false)
  private User reporter;

  @Column(name = "due_date")
  private LocalDate dueDate;

  @Column(length = 120)
  private String environment;

  @Column(name = "affected_version", length = 60)
  private String affectedVersion;

  @Column(name = "fixed_version", length = 60)
  private String fixedVersion;

  @Column(name = "steps_to_reproduce", columnDefinition = "TEXT")
  private String stepsToReproduce;

  @Column(name = "expected_result", columnDefinition = "TEXT")
  private String expectedResult;

  @Column(name = "actual_result", columnDefinition = "TEXT")
  private String actualResult;

  @Column(name = "story_points", nullable = false)
  private Integer storyPoints = 3;

  @Column(name = "reopened_count", nullable = false)
  private Integer reopenedCount = 0;

  @ManyToMany(fetch = FetchType.EAGER)
  @JoinTable(
      name = "issue_labels",
      joinColumns = @JoinColumn(name = "issue_id"),
      inverseJoinColumns = @JoinColumn(name = "label_id")
  )
  private Set<Label> labels = new HashSet<>();

  @Column(name = "resolved_at")
  private Instant resolvedAt;

  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() { this.updatedAt = Instant.now(); }

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public String getIssueKey() { return issueKey; }
  public void setIssueKey(String issueKey) { this.issueKey = issueKey; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public Project getProject() { return project; }
  public void setProject(Project project) { this.project = project; }
  public ProjectModule getModule() { return module; }
  public void setModule(ProjectModule module) { this.module = module; }
  public Sprint getSprint() { return sprint; }
  public void setSprint(Sprint sprint) { this.sprint = sprint; }
  public String getIssueType() { return issueType; }
  public void setIssueType(String issueType) { this.issueType = issueType; }
  public String getPriority() { return priority; }
  public void setPriority(String priority) { this.priority = priority; }
  public String getSeverity() { return severity; }
  public void setSeverity(String severity) { this.severity = severity; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public User getAssignee() { return assignee; }
  public void setAssignee(User assignee) { this.assignee = assignee; }
  public User getReporter() { return reporter; }
  public void setReporter(User reporter) { this.reporter = reporter; }
  public LocalDate getDueDate() { return dueDate; }
  public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
  public String getEnvironment() { return environment; }
  public void setEnvironment(String environment) { this.environment = environment; }
  public String getAffectedVersion() { return affectedVersion; }
  public void setAffectedVersion(String affectedVersion) { this.affectedVersion = affectedVersion; }
  public String getFixedVersion() { return fixedVersion; }
  public void setFixedVersion(String fixedVersion) { this.fixedVersion = fixedVersion; }
  public String getStepsToReproduce() { return stepsToReproduce; }
  public void setStepsToReproduce(String stepsToReproduce) { this.stepsToReproduce = stepsToReproduce; }
  public String getExpectedResult() { return expectedResult; }
  public void setExpectedResult(String expectedResult) { this.expectedResult = expectedResult; }
  public String getActualResult() { return actualResult; }
  public void setActualResult(String actualResult) { this.actualResult = actualResult; }
  public Integer getStoryPoints() { return storyPoints; }
  public void setStoryPoints(Integer storyPoints) { this.storyPoints = storyPoints; }
  public Integer getReopenedCount() { return reopenedCount; }
  public void setReopenedCount(Integer reopenedCount) { this.reopenedCount = reopenedCount; }
  public Set<Label> getLabels() { return labels; }
  public void setLabels(Set<Label> labels) { this.labels = labels; }
  public Instant getResolvedAt() { return resolvedAt; }
  public void setResolvedAt(Instant resolvedAt) { this.resolvedAt = resolvedAt; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
