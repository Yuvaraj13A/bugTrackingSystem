package com.bugpilot.repository;

import com.bugpilot.model.Issue;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IssueRepository extends JpaRepository<Issue, Long> {
  Optional<Issue> findByIssueKeyIgnoreCase(String issueKey);
  List<Issue> findByProjectIdOrderByCreatedAtDesc(Long projectId);
  List<Issue> findByModuleIdOrderByCreatedAtDesc(Long moduleId);
  List<Issue> findBySprintIdOrderByCreatedAtDesc(Long sprintId);
  List<Issue> findBySprintIsNullOrderByCreatedAtDesc();
  List<Issue> findByAssigneeIdOrderByDueDateAsc(Long assigneeId);
}
