package com.bugpilot.repository;

import com.bugpilot.model.Role;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleRepository extends JpaRepository<Role, Long> {
  boolean existsByNameIgnoreCase(String name);
}