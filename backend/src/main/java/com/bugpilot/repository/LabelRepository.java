package com.bugpilot.repository;

import com.bugpilot.model.Label;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LabelRepository extends JpaRepository<Label, Long> {
  Optional<Label> findByNameIgnoreCase(String name);
}
