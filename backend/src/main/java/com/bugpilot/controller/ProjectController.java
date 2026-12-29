package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.Project;
import com.bugpilot.model.User;
import com.bugpilot.repository.IssueRepository;
import com.bugpilot.repository.ModuleRepository;
import com.bugpilot.repository.ProjectRepository;
import com.bugpilot.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {
  private final ProjectRepository projects;
  private final ModuleRepository modules;
  private final IssueRepository issues;
  private final UserRepository users;

  public record ProjectReq(
      @NotBlank String name,
      @NotBlank String projectKey,
      String description,
      Long ownerId,
      List<Long> memberIds,
      String startDate,
      String targetDate,
      String status,
      String color
  ) {}

  public ProjectController(
      ProjectRepository projects,
      ModuleRepository modules,
      IssueRepository issues,
      UserRepository users
  ) {
    this.projects = projects;
    this.modules = modules;
    this.issues = issues;
    this.users = users;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(required = false, defaultValue = "") String status,
      @RequestParam(required = false, defaultValue = "") String search
  ) {
    String q = search.trim().toLowerCase();
    var list = projects.findAllByOrderByCreatedAtDesc().stream()
        .filter(p -> status.isBlank() || status.equals(p.getStatus()))
        .filter(p -> q.isBlank() || (p.getName() + " " + p.getProjectKey() + " " + Optional.ofNullable(p.getDescription()).orElse("")).toLowerCase().contains(q))
        .map(p -> DtoMapper.project(p, modules.findByProjectIdOrderByNameAsc(p.getId()), issues.findByProjectIdOrderByCreatedAtDesc(p.getId())))
        .toList();
    return Map.of("projects", list);
  }

  @GetMapping("/{id}")
  public Map<String, Object> get(@PathVariable Long id) {
    Project p = projects.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
    var projModules = modules.findByProjectIdOrderByNameAsc(id);
    var projIssues = issues.findByProjectIdOrderByCreatedAtDesc(id);
    return Map.of(
        "project", DtoMapper.project(p, projModules, projIssues),
        "modules", projModules.stream().map(m -> DtoMapper.module(m, issues.findByModuleIdOrderByCreatedAtDesc(m.getId()))).toList(),
        "issues", projIssues.stream().map(DtoMapper::issue).toList()
    );
  }

  @PostMapping
  public ResponseEntity<Map<String, Object>> create(@Valid @RequestBody ProjectReq req, @AuthenticationPrincipal User actor) {
    Project p = new Project();
    p.setName(req.name().trim());
    p.setProjectKey(req.projectKey().trim().toUpperCase());
    p.setDescription(req.description());
    User owner = req.ownerId() != null ? users.findById(req.ownerId()).orElse(actor) : actor;
    p.setOwner(owner);
    Set<User> members = new HashSet<>();
    members.add(owner);
    if (req.memberIds() != null) members.addAll(users.findAllById(req.memberIds()));
    p.setMembers(members);
    p.setStartDate(req.startDate() != null ? LocalDate.parse(req.startDate()) : LocalDate.now());
    p.setTargetDate(req.targetDate() != null ? LocalDate.parse(req.targetDate()) : LocalDate.now().plusDays(45));
    p.setStatus(req.status() != null ? req.status() : "Active");
    p.setColor(req.color() != null ? req.color() : "#556EE6");
    projects.save(p);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("project", DtoMapper.project(p, List.of(), List.of())));
  }

  @PatchMapping("/{id}")
  public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
    Project p = projects.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
    if (body.containsKey("name")) p.setName(String.valueOf(body.get("name")).trim());
    if (body.containsKey("projectKey")) p.setProjectKey(String.valueOf(body.get("projectKey")).trim().toUpperCase());
    if (body.containsKey("description")) p.setDescription(String.valueOf(body.get("description")));
    if (body.containsKey("status")) p.setStatus(String.valueOf(body.get("status")));
    if (body.containsKey("color")) p.setColor(String.valueOf(body.get("color")));
    if (body.containsKey("ownerId") && body.get("ownerId") != null) {
      Long ownerId = Long.parseLong(String.valueOf(body.get("ownerId")));
      users.findById(ownerId).ifPresent(p::setOwner);
    }
    if (body.containsKey("memberIds") && body.get("memberIds") instanceof List<?> rawIds) {
      List<Long> ids = rawIds.stream().map(v -> Long.parseLong(String.valueOf(v))).collect(Collectors.toList());
      p.setMembers(new HashSet<>(users.findAllById(ids)));
    }
    projects.save(p);
    return Map.of("project", DtoMapper.project(p, modules.findByProjectIdOrderByNameAsc(id), issues.findByProjectIdOrderByCreatedAtDesc(id)));
  }

  @DeleteMapping("/{id}")
  public Map<String, Object> delete(@PathVariable Long id) {
    if (!projects.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found.");
    projects.deleteById(id);
    return Map.of("ok", true);
  }
}
