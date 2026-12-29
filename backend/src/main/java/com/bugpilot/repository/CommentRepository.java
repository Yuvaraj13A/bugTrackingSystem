package com.bugpilot.repository;

import com.bugpilot.model.Comment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, Long> {
  List<Comment> findByIssueIdOrderByCreatedAtAsc(Long issueId);
}
