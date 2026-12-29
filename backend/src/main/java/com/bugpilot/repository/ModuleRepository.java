package com.bugpilot.repository;

import com.bugpilot.model.ProjectModule;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ModuleRepository extends JpaRepository<ProjectModule, Long> {
  List<ProjectModule> findByProjectIdOrderByNameAsc(Long projectId);
  List<ProjectModule> findByStatusOrderByNameAsc(String status);
  List<ProjectModule> findByProjectIdAndStatusOrderByNameAsc(Long projectId, String status);
  List<ProjectModule> findAllByOrderByProjectIdAscNameAsc();
}
