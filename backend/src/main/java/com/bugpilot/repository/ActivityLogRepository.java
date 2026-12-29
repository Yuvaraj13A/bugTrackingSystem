package com.bugpilot.repository;

import com.bugpilot.model.ActivityLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {
  List<ActivityLog> findTop20ByOrderByCreatedAtDesc();
  List<ActivityLog> findByIssueIdOrderByCreatedAtDesc(Long issueId);
}
