package com.bugpilot.repository;

import com.bugpilot.model.Sprint;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SprintRepository extends JpaRepository<Sprint, Long> {
  List<Sprint> findByProjectIdOrderByStartDateDesc(Long projectId);
  List<Sprint> findAllByOrderByStartDateDesc();
}
