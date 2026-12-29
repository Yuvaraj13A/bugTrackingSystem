package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.ActivityLog;
import com.bugpilot.model.Issue;
import com.bugpilot.model.Project;
import com.bugpilot.model.Sprint;
import com.bugpilot.model.User;
import com.bugpilot.repository.ActivityLogRepository;
import com.bugpilot.repository.IssueRepository;
import com.bugpilot.repository.ProjectRepository;
import com.bugpilot.repository.SprintRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/sprints")
public class SprintController {
  private final SprintRepository sprints;
  private final ProjectRepository projects;
  private final IssueRepository issues;
  private final ActivityLogRepository activities;

  public record SprintReq(
      @NotNull Long projectId,
      @NotBlank String name,
      String goal,
      @NotBlank String startDate,
      @NotBlank String endDate,
      String status
  ) {}

  public SprintController(
      SprintRepository sprints,
      ProjectRepository projects,
      IssueRepository issues,
      ActivityLogRepository activities
  ) {
    this.sprints = sprints;
    this.projects = projects;
    this.issues = issues;
    this.activities = activities;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(required = false) Long projectId,
      @RequestParam(required = false, defaultValue = "") String status
  ) {
    List<Sprint> raw = projectId != null
        ? sprints.findByProjectIdOrderByStartDateDesc(projectId)
        : sprints.findAllByOrderByStartDateDesc();
    List<Issue> allIssues = issues.findAll();

    var result = raw.stream()
        .filter(s -> status.isBlank() || status.equals(s.getStatus()))
        .map(s -> {
          var sIssues = allIssues.stream()
              .filter(i -> i.getSprint() != null && Objects.equals(i.getSprint().getId(), s.getId()))
              .toList();
          return DtoMapper.sprint(s, sIssues);
        })
        .toList();
    return Map.of("sprints", result);
  }

  @PostMapping
  public ResponseEntity<Map<String, Object>> create(
      @Valid @RequestBody SprintReq req,
      @AuthenticationPrincipal User actor
  ) {
    Project project = projects.findById(req.projectId())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
    Sprint s = new Sprint();
    s.setProject(project);
    s.setName(req.name().trim());
    s.setGoal(req.goal() != null ? req.goal() : "");
    s.setStartDate(LocalDate.parse(req.startDate()));
    s.setEndDate(LocalDate.parse(req.endDate()));
    s.setStatus(req.status() != null && !req.status().isBlank() ? req.status() : "Planned");
    sprints.save(s);

    ActivityLog log = new ActivityLog();
    log.setProjectId(project.getId());
    log.setActor(actor);
    log.setActionType("sprint_created");
    log.setSummary("created sprint " + s.getName());
    activities.save(log);

    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("sprint", DtoMapper.sprint(s, List.of())));
  }

  @PatchMapping("/{id}")
  public Map<String, Object> update(
      @PathVariable Long id,
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal User actor
  ) {
    Sprint s = sprints.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sprint not found."));
    if (body.containsKey("projectId") && body.get("projectId") != null) {
      Long projId = Long.parseLong(String.valueOf(body.get("projectId")));
      projects.findById(projId).ifPresent(s::setProject);
    }
    if (body.containsKey("name")) s.setName(String.valueOf(body.get("name")).trim());
    if (body.containsKey("goal")) s.setGoal(String.valueOf(body.get("goal")));
    if (body.containsKey("startDate") && body.get("startDate") != null) {
      s.setStartDate(LocalDate.parse(String.valueOf(body.get("startDate"))));
    }
    if (body.containsKey("endDate") && body.get("endDate") != null) {
      s.setEndDate(LocalDate.parse(String.valueOf(body.get("endDate"))));
    }
    if (body.containsKey("status")) s.setStatus(String.valueOf(body.get("status")));
    sprints.save(s);

    ActivityLog log = new ActivityLog();
    log.setProjectId(s.getProject().getId());
    log.setActor(actor);
    log.setActionType("sprint_updated");
    log.setSummary("updated sprint " + s.getName());
    activities.save(log);

    var sIssues = issues.findAll().stream()
        .filter(i -> i.getSprint() != null && Objects.equals(i.getSprint().getId(), s.getId()))
        .toList();
    return Map.of("sprint", DtoMapper.sprint(s, sIssues));
  }

  @DeleteMapping("/{id}")
  public Map<String, Object> delete(@PathVariable Long id) {
    Sprint s = sprints.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sprint not found."));
    issues.findAll().stream()
        .filter(i -> i.getSprint() != null && Objects.equals(i.getSprint().getId(), id))
        .forEach(i -> {
          i.setSprint(null);
          issues.save(i);
        });
    sprints.delete(s);
    return Map.of("ok", true);
  }
}
