package com.bugpilot.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(
    name = "modules",
    uniqueConstraints = @UniqueConstraint(columnNames = {"project_id", "module_key"})
)
public class ProjectModule {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "project_id", nullable = false)
  private Project project;

  @Column(nullable = false, length = 140)
  private String name;

  @Column(name = "module_key", nullable = false, length = 16)
  private String moduleKey;

  @Column(columnDefinition = "TEXT")
  private String description;

  @ManyToOne(fetch = FetchType.EAGER)
  @JoinColumn(name = "owner_id", nullable = false)
  private User owner;

  @ManyToMany(fetch = FetchType.EAGER)
  @JoinTable(
      name = "module_members",
      joinColumns = @JoinColumn(name = "module_id"),
      inverseJoinColumns = @JoinColumn(name = "user_id")
  )
  private Set<User> members = new HashSet<>();

  @Column(name = "start_date", nullable = false)
  private LocalDate startDate;

  @Column(name = "target_date", nullable = false)
  private LocalDate targetDate;

  @Column(nullable = false, length = 30)
  private String status = "Active";

  @Column(nullable = false, length = 20)
  private String color = "#556EE6";

  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt = Instant.now();

  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt = Instant.now();

  @PreUpdate
  void onUpdate() { this.updatedAt = Instant.now(); }

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }
  public Project getProject() { return project; }
  public void setProject(Project project) { this.project = project; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getModuleKey() { return moduleKey; }
  public void setModuleKey(String moduleKey) { this.moduleKey = moduleKey; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public User getOwner() { return owner; }
  public void setOwner(User owner) { this.owner = owner; }
  public Set<User> getMembers() { return members; }
  public void setMembers(Set<User> members) { this.members = members; }
  public LocalDate getStartDate() { return startDate; }
  public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
  public LocalDate getTargetDate() { return targetDate; }
  public void setTargetDate(LocalDate targetDate) { this.targetDate = targetDate; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public String getColor() { return color; }
  public void setColor(String color) { this.color = color; }
  public Instant getCreatedAt() { return createdAt; }
  public Instant getUpdatedAt() { return updatedAt; }
}
