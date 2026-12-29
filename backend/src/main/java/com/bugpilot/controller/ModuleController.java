package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.ActivityLog;
import com.bugpilot.model.Project;
import com.bugpilot.model.ProjectModule;
import com.bugpilot.model.User;
import com.bugpilot.repository.ActivityLogRepository;
import com.bugpilot.repository.IssueRepository;
import com.bugpilot.repository.ModuleRepository;
import com.bugpilot.repository.ProjectRepository;
import com.bugpilot.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/modules")
public class ModuleController {
  private final ModuleRepository modules;
  private final ProjectRepository projects;
  private final IssueRepository issues;
  private final UserRepository users;
  private final ActivityLogRepository activities;

  public record ModuleReq(
      @NotNull Long projectId,
      @NotBlank String name,
      @NotBlank String moduleKey,
      String description,
      Long ownerId,
      List<Long> memberIds,
      String startDate,
      String targetDate,
      String status,
      String color
  ) {}

  public ModuleController(
      ModuleRepository modules,
      ProjectRepository projects,
      IssueRepository issues,
      UserRepository users,
      ActivityLogRepository activities
  ) {
    this.modules = modules;
    this.projects = projects;
    this.issues = issues;
    this.users = users;
    this.activities = activities;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(required = false) Long projectId,
      @RequestParam(required = false, defaultValue = "") String status,
      @RequestParam(required = false, defaultValue = "") String search
  ) {
    List<ProjectModule> raw;
    if (projectId != null && !status.isBlank()) {
      raw = modules.findByProjectIdAndStatusOrderByNameAsc(projectId, status);
    } else if (projectId != null) {
      raw = modules.findByProjectIdOrderByNameAsc(projectId);
    } else if (!status.isBlank()) {
      raw = modules.findByStatusOrderByNameAsc(status);
    } else {
      raw = modules.findAllByOrderByProjectIdAscNameAsc();
    }
    String q = search.trim().toLowerCase();
    var result = raw.stream()
        .filter(m -> q.isBlank() || (m.getName() + " " + m.getModuleKey() + " " + Optional.ofNullable(m.getDescription()).orElse("")).toLowerCase().contains(q))
        .map(m -> DtoMapper.module(m, issues.findByModuleIdOrderByCreatedAtDesc(m.getId())))
        .toList();
    return Map.of("modules", result);
  }

  @GetMapping("/{id}")
  public Map<String, Object> get(@PathVariable Long id) {
    ProjectModule m = modules.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Module not found."));
    var modIssues = issues.findByModuleIdOrderByCreatedAtDesc(id);
    return Map.of(
        "module", DtoMapper.module(m, modIssues),
        "issues", modIssues.stream().map(DtoMapper::issue).toList()
    );
  }

  @PostMapping
  public ResponseEntity<Map<String, Object>> create(@Valid @RequestBody ModuleReq req, @AuthenticationPrincipal User actor) {
    Project project = projects.findById(req.projectId())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
    User owner = req.ownerId() != null ? users.findById(req.ownerId()).orElse(actor) : actor;

    ProjectModule m = new ProjectModule();
    m.setProject(project);
    m.setName(req.name().trim());
    m.setModuleKey(req.moduleKey().trim().toUpperCase());
    m.setDescription(req.description());
    m.setOwner(owner);
    Set<User> members = new HashSet<>();
    members.add(owner);
    if (req.memberIds() != null) members.addAll(users.findAllById(req.memberIds()));
    m.setMembers(members);
    m.setStartDate(req.startDate() != null ? LocalDate.parse(req.startDate()) : LocalDate.now());
    m.setTargetDate(req.targetDate() != null ? LocalDate.parse(req.targetDate()) : LocalDate.now().plusDays(30));
    m.setStatus(req.status() != null ? req.status() : "Active");
    m.setColor(req.color() != null ? req.color() : project.getColor());
    modules.save(m);

    ActivityLog log = new ActivityLog();
    log.setProjectId(project.getId());
    log.setActor(actor);
    log.setActionType("module_created");
    log.setSummary("created module " + m.getName() + " (" + m.getModuleKey() + ") in " + project.getName());
    activities.save(log);

    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("module", DtoMapper.module(m, List.of())));
  }

  @PatchMapping("/{id}")
  public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body, @AuthenticationPrincipal User actor) {
    ProjectModule m = modules.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Module not found."));
    if (body.containsKey("name")) m.setName(String.valueOf(body.get("name")).trim());
    if (body.containsKey("moduleKey")) m.setModuleKey(String.valueOf(body.get("moduleKey")).trim().toUpperCase());
    if (body.containsKey("description")) m.setDescription(String.valueOf(body.get("description")));
    if (body.containsKey("status")) m.setStatus(String.valueOf(body.get("status")));
    if (body.containsKey("color")) m.setColor(String.valueOf(body.get("color")));
    if (body.containsKey("startDate") && body.get("startDate") != null) {
      m.setStartDate(LocalDate.parse(String.valueOf(body.get("startDate"))));
    }
    if (body.containsKey("targetDate") && body.get("targetDate") != null) {
      m.setTargetDate(LocalDate.parse(String.valueOf(body.get("targetDate"))));
    }
    if (body.containsKey("ownerId") && body.get("ownerId") != null) {
      Long ownerId = Long.parseLong(String.valueOf(body.get("ownerId")));
      users.findById(ownerId).ifPresent(m::setOwner);
    }
    if (body.containsKey("memberIds") && body.get("memberIds") instanceof List<?> rawIds) {
      List<Long> ids = rawIds.stream().map(v -> Long.parseLong(String.valueOf(v))).collect(Collectors.toList());
      m.setMembers(new HashSet<>(users.findAllById(ids)));
    }
    modules.save(m);

    ActivityLog log = new ActivityLog();
    log.setProjectId(m.getProject().getId());
    log.setActor(actor);
    log.setActionType("module_updated");
    log.setSummary("updated module " + m.getName());
    activities.save(log);

    return Map.of("module", DtoMapper.module(m, issues.findByModuleIdOrderByCreatedAtDesc(id)));
  }

  @DeleteMapping("/{id}")
  public Map<String, Object> delete(@PathVariable Long id) {
    if (!modules.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Module not found.");
    modules.deleteById(id);
    return Map.of("ok", true);
  }
}
