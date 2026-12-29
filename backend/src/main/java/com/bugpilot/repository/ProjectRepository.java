package com.bugpilot.repository;

import com.bugpilot.model.Project;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {
  List<Project> findByStatusOrderByCreatedAtDesc(String status);
  List<Project> findAllByOrderByCreatedAtDesc();
}
