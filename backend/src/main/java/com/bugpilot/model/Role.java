package com.bugpilot.model;

import jakarta.persistence.*;

@Entity
@Table(name = "roles")
public class Role {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, unique = true, length = 60)
  private String name;

  private String description;

  // Built-in roles cannot be renamed or deleted
  private boolean systemRole;

  public Long getId() { return id; }
  public String getName() { return name; }
  public void setName(String name) { this.name = name; }
  public String getDescription() { return description; }
  public void setDescription(String description) { this.description = description; }
  public boolean isSystemRole() { return systemRole; }
  public void setSystemRole(boolean systemRole) { this.systemRole = systemRole; }
}