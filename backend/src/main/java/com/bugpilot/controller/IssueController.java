package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.*;
import com.bugpilot.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/issues")
public class IssueController {
  private static final Map<String, Integer> PRIORITY_RANK = Map.of(
      "Critical", 4, "High", 3, "Medium", 2, "Low", 1
  );
  private static final Map<String, Integer> SEVERITY_RANK = Map.of(
      "Blocker", 5, "Critical", 4, "Major", 3, "Minor", 2, "Trivial", 1
  );
  private static final Pattern KEY_NUM = Pattern.compile("-(\\d+)$");

  private final IssueRepository issues;
  private final ProjectRepository projects;
  private final ModuleRepository modules;
  private final SprintRepository sprints;
  private final UserRepository users;
  private final LabelRepository labels;
  private final CommentRepository comments;
  private final ActivityLogRepository activities;

  public record IssueReq(
      @NotBlank String title,
      @NotBlank String description,
      @NotNull Long projectId,
      Long moduleId,
      Long sprintId,
      String issueType,
      String priority,
      String severity,
      String status,
      Long assigneeId,
      String dueDate,
      String environment,
      String affectedVersion,
      String fixedVersion,
      String stepsToReproduce,
      String expectedResult,
      String actualResult,
      Integer storyPoints,
      List<String> labels
  ) {}

  public record BulkReq(
      @NotNull List<Long> ids,
      String status,
      Long assigneeId,
      Long moduleId,
      Long sprintId
  ) {}

  public record CommentReq(@NotBlank String body) {}

  public IssueController(
      IssueRepository issues, ProjectRepository projects, ModuleRepository modules,
      SprintRepository sprints, UserRepository users, LabelRepository labels,
      CommentRepository comments, ActivityLogRepository activities
  ) {
    this.issues = issues;
    this.projects = projects;
    this.modules = modules;
    this.sprints = sprints;
    this.users = users;
    this.labels = labels;
    this.comments = comments;
    this.activities = activities;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(required = false, defaultValue = "") String search,
      @RequestParam(required = false, defaultValue = "") String status,
      @RequestParam(required = false, defaultValue = "") String priority,
      @RequestParam(required = false, defaultValue = "") String severity,
      @RequestParam(required = false, defaultValue = "") String issueType,
      @RequestParam(required = false) Long projectId,
      @RequestParam(required = false, defaultValue = "") String moduleId,
      @RequestParam(required = false, defaultValue = "") String sprintId,
      @RequestParam(required = false, defaultValue = "") String assigneeId,
      @RequestParam(required = false, defaultValue = "") String dateFrom,
      @RequestParam(required = false, defaultValue = "") String dateTo,
      @RequestParam(required = false, defaultValue = "createdAt") String sortBy,
      @RequestParam(required = false, defaultValue = "desc") String sortDir,
      @RequestParam(required = false, defaultValue = "1") int page,
      @RequestParam(required = false, defaultValue = "100") int limit
  ) {
    String q = search.trim().toLowerCase();
    int dir = "asc".equalsIgnoreCase(sortDir) ? 1 : -1;

    var filtered = new ArrayList<>(issues.findAll().stream()
        .filter(i -> status.isBlank() || status.equals(i.getStatus()))
        .filter(i -> priority.isBlank() || priority.equals(i.getPriority()))
        .filter(i -> severity.isBlank() || severity.equals(i.getSeverity()))
        .filter(i -> issueType.isBlank() || issueType.equals(i.getIssueType()))
        .filter(i -> projectId == null || Objects.equals(i.getProject().getId(), projectId))
        .filter(i -> moduleId.isBlank()
            || ("unassigned".equals(moduleId) ? i.getModule() == null
                : i.getModule() != null && String.valueOf(i.getModule().getId()).equals(moduleId)))
        .filter(i -> sprintId.isBlank()
            || ("backlog".equals(sprintId) ? i.getSprint() == null
                : i.getSprint() != null && String.valueOf(i.getSprint().getId()).equals(sprintId)))
        .filter(i -> assigneeId.isBlank()
            || ("unassigned".equals(assigneeId) ? i.getAssignee() == null
                : i.getAssignee() != null && String.valueOf(i.getAssignee().getId()).equals(assigneeId)))
        .filter(i -> dateFrom.isBlank() || i.getCreatedAt().toString().substring(0, 10).compareTo(dateFrom) >= 0)
        .filter(i -> dateTo.isBlank() || i.getCreatedAt().toString().substring(0, 10).compareTo(dateTo) <= 0)
        .filter(i -> {
          if (q.isBlank()) return true;
          String modInfo = i.getModule() != null ? i.getModule().getName() + " " + i.getModule().getModuleKey() : "";
          String labelInfo = i.getLabels().stream().map(Label::getName).collect(Collectors.joining(" "));
          return (i.getIssueKey() + " " + i.getTitle() + " " + i.getDescription() + " " + modInfo + " " + labelInfo)
              .toLowerCase().contains(q);
        })
        .toList());

    filtered.sort((a, b) -> switch (sortBy) {
      case "issueKey" -> a.getIssueKey().compareTo(b.getIssueKey()) * dir;
      case "title" -> a.getTitle().compareToIgnoreCase(b.getTitle()) * dir;
      case "priority" -> Integer.compare(PRIORITY_RANK.getOrDefault(a.getPriority(), 0), PRIORITY_RANK.getOrDefault(b.getPriority(), 0)) * dir;
      case "severity" -> Integer.compare(SEVERITY_RANK.getOrDefault(a.getSeverity(), 0), SEVERITY_RANK.getOrDefault(b.getSeverity(), 0)) * dir;
      case "status" -> a.getStatus().compareTo(b.getStatus()) * dir;
      case "dueDate" -> {
        String da = a.getDueDate() != null ? a.getDueDate().toString() : "9999-99-99";
        String db = b.getDueDate() != null ? b.getDueDate().toString() : "9999-99-99";
        yield da.compareTo(db) * dir;
      }
      case "updatedAt" -> a.getUpdatedAt().compareTo(b.getUpdatedAt()) * dir;
      default -> a.getCreatedAt().compareTo(b.getCreatedAt()) * dir;
    });

    int safePage = Math.max(1, page);
    int safeLimit = Math.min(200, Math.max(1, limit));
    int from = Math.min(filtered.size(), (safePage - 1) * safeLimit);
    int to = Math.min(filtered.size(), from + safeLimit);
    var items = filtered.subList(from, to).stream().map(DtoMapper::issue).toList();
    int totalPages = Math.max(1, (int) Math.ceil(filtered.size() / (double) safeLimit));

    return Map.of("items", items, "total", filtered.size(), "page", safePage, "limit", safeLimit, "totalPages", totalPages);
  }

  @GetMapping("/{idOrKey}")
  public Map<String, Object> get(@PathVariable String idOrKey) {
    Issue i = findByIdOrKey(idOrKey);
    Map<String, Object> dto = new LinkedHashMap<>(DtoMapper.issue(i));
    dto.put("comments", comments.findByIssueIdOrderByCreatedAtAsc(i.getId()).stream().map(c -> {
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", c.getId());
      m.put("issueId", i.getId());
      m.put("authorId", c.getAuthor().getId());
      m.put("author", DtoMapper.user(c.getAuthor()));
      m.put("body", c.getBody());
      m.put("createdAt", c.getCreatedAt().toString());
      m.put("updatedAt", c.getUpdatedAt().toString());
      return m;
    }).toList());
    dto.put("activities", activities.findByIssueIdOrderByCreatedAtDesc(i.getId()).stream().map(DtoMapper::activity).toList());
    return Map.of("issue", dto);
  }

  @PostMapping
  public ResponseEntity<Map<String, Object>> create(@Valid @RequestBody IssueReq req, @AuthenticationPrincipal User actor) {
    Project project = projects.findById(req.projectId())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found."));
    Issue i = new Issue();
    i.setIssueKey(nextIssueKey());
    i.setTitle(req.title().trim());
    i.setDescription(req.description().trim());
    i.setProject(project);
    if (req.moduleId() != null) i.setModule(modules.findById(req.moduleId()).orElse(null));
    if (req.sprintId() != null) i.setSprint(sprints.findById(req.sprintId()).orElse(null));
    i.setIssueType(Optional.ofNullable(req.issueType()).orElse("Bug"));
    i.setPriority(Optional.ofNullable(req.priority()).orElse("Medium"));
    i.setSeverity(Optional.ofNullable(req.severity()).orElse("Major"));
    i.setStatus(Optional.ofNullable(req.status()).orElse("Open"));
    if ("Resolved".equals(i.getStatus()) || "Closed".equals(i.getStatus())) i.setResolvedAt(Instant.now());
    if (req.assigneeId() != null) i.setAssignee(users.findById(req.assigneeId()).orElse(null));
    i.setReporter(actor);
    if (req.dueDate() != null && !req.dueDate().isBlank()) i.setDueDate(LocalDate.parse(req.dueDate()));
    i.setEnvironment(req.environment());
    i.setAffectedVersion(req.affectedVersion());
    i.setFixedVersion(req.fixedVersion());
    i.setStepsToReproduce(req.stepsToReproduce());
    i.setExpectedResult(req.expectedResult());
    i.setActualResult(req.actualResult());
    i.setStoryPoints(req.storyPoints() != null ? req.storyPoints() : 3);
    if (req.labels() != null) i.setLabels(resolveLabels(req.labels()));
    issues.save(i);

    recordActivity(i.getId(), project.getId(), actor, "issue_created", "reported " + i.getIssueKey() + ": " + i.getTitle());
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("issue", DtoMapper.issue(i)));
  }

  @PostMapping("/bulk")
  public Map<String, Object> bulkUpdate(@RequestBody Map<String, Object> body, @AuthenticationPrincipal User actor) {
    if (!(body.get("ids") instanceof List<?> rawIds) || rawIds.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one issue.");
    }
    List<Map<String, Object>> updated = new ArrayList<>();
    for (Object rawId : rawIds) {
      long id = Long.parseLong(String.valueOf(rawId));
      issues.findById(id).ifPresent(issue -> {
        applyUpdates(issue, body, actor);
        updated.add(DtoMapper.issue(issue));
      });
    }
    return Map.of("issues", updated, "updatedCount", updated.size());
  }

  @PatchMapping("/{idOrKey}")
  public Map<String, Object> update(@PathVariable String idOrKey, @RequestBody Map<String, Object> body, @AuthenticationPrincipal User actor) {
    Issue i = findByIdOrKey(idOrKey);
    applyUpdates(i, body, actor);
    return Map.of("issue", DtoMapper.issue(i));
  }

  @DeleteMapping("/{idOrKey}")
  public Map<String, Object> delete(@PathVariable String idOrKey) {
    issues.delete(findByIdOrKey(idOrKey));
    return Map.of("ok", true);
  }

  @PostMapping("/{idOrKey}/comments")
  public ResponseEntity<Map<String, Object>> addComment(
      @PathVariable String idOrKey,
      @Valid @RequestBody CommentReq req,
      @AuthenticationPrincipal User actor
  ) {
    Issue i = findByIdOrKey(idOrKey);
    Comment c = new Comment();
    c.setIssue(i);
    c.setAuthor(actor);
    c.setBody(req.body().trim());
    comments.save(c);
    recordActivity(i.getId(), i.getProject().getId(), actor, "comment_added", "commented on " + i.getIssueKey());
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("comment", Map.of(
        "id", c.getId(), "issueId", i.getId(), "authorId", actor.getId(),
        "author", DtoMapper.user(actor), "body", c.getBody(),
        "createdAt", c.getCreatedAt().toString(), "updatedAt", c.getUpdatedAt().toString()
    )));
  }

  @PatchMapping("/{idOrKey}/comments/{commentId}")
  public Map<String, Object> editComment(
      @PathVariable String idOrKey,
      @PathVariable Long commentId,
      @Valid @RequestBody CommentReq req,
      @AuthenticationPrincipal User actor
  ) {
    Issue i = findByIdOrKey(idOrKey);
    Comment c = comments.findById(commentId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found."));
    if (!Objects.equals(c.getIssue().getId(), i.getId())) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found on this issue.");
    }
    if (!Objects.equals(c.getAuthor().getId(), actor.getId()) && !"Admin".equals(actor.getRole())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only edit your own comments.");
    }
    c.setBody(req.body().trim());
    comments.save(c);
    return Map.of("comment", Map.of(
        "id", c.getId(), "issueId", i.getId(), "authorId", c.getAuthor().getId(),
        "author", DtoMapper.user(c.getAuthor()), "body", c.getBody(),
        "createdAt", c.getCreatedAt().toString(), "updatedAt", c.getUpdatedAt().toString()
    ));
  }

  @DeleteMapping("/{idOrKey}/comments/{commentId}")
  public Map<String, Object> deleteComment(
      @PathVariable String idOrKey,
      @PathVariable Long commentId,
      @AuthenticationPrincipal User actor
  ) {
    Issue i = findByIdOrKey(idOrKey);
    Comment c = comments.findById(commentId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found."));
    if (!Objects.equals(c.getIssue().getId(), i.getId())) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found on this issue.");
    }
    if (!Objects.equals(c.getAuthor().getId(), actor.getId()) && !"Admin".equals(actor.getRole())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only delete your own comments.");
    }
    comments.delete(c);
    return Map.of("ok", true);
  }

  @SuppressWarnings("unchecked")
  private void applyUpdates(Issue i, Map<String, Object> body, User actor) {
    if (body.containsKey("title") && body.get("title") != null) i.setTitle(String.valueOf(body.get("title")).trim());
    if (body.containsKey("description") && body.get("description") != null) i.setDescription(String.valueOf(body.get("description")));
    if (body.containsKey("issueType") && body.get("issueType") != null) i.setIssueType(String.valueOf(body.get("issueType")));
    if (body.containsKey("projectId") && body.get("projectId") != null) {
      projects.findById(Long.parseLong(String.valueOf(body.get("projectId")))).ifPresent(i::setProject);
    }
    if (body.containsKey("status") && body.get("status") != null && !String.valueOf(body.get("status")).isBlank()) {
      String nextStatus = String.valueOf(body.get("status"));
      i.setStatus(nextStatus);
      if ("Resolved".equals(nextStatus) || "Closed".equals(nextStatus)) {
        if (i.getResolvedAt() == null) i.setResolvedAt(Instant.now());
      } else if ("Reopened".equals(nextStatus)) {
        i.setReopenedCount(i.getReopenedCount() + 1);
        i.setResolvedAt(null);
      }
    }
    if (body.containsKey("priority") && body.get("priority") != null) i.setPriority(String.valueOf(body.get("priority")));
    if (body.containsKey("severity") && body.get("severity") != null) i.setSeverity(String.valueOf(body.get("severity")));
    if (body.containsKey("moduleId")) {
      Object val = body.get("moduleId");
      i.setModule(val == null || String.valueOf(val).isBlank() ? null : modules.findById(Long.parseLong(String.valueOf(val))).orElse(null));
    }
    if (body.containsKey("assigneeId")) {
      Object val = body.get("assigneeId");
      i.setAssignee(val == null || String.valueOf(val).isBlank() ? null : users.findById(Long.parseLong(String.valueOf(val))).orElse(null));
    }
    if (body.containsKey("sprintId")) {
      Object val = body.get("sprintId");
      i.setSprint(val == null || String.valueOf(val).isBlank() ? null : sprints.findById(Long.parseLong(String.valueOf(val))).orElse(null));
    }
    if (body.containsKey("dueDate")) {
      Object val = body.get("dueDate");
      i.setDueDate(val == null || String.valueOf(val).isBlank() ? null : LocalDate.parse(String.valueOf(val)));
    }
    if (body.containsKey("environment")) i.setEnvironment(body.get("environment") != null ? String.valueOf(body.get("environment")) : null);
    if (body.containsKey("affectedVersion")) i.setAffectedVersion(body.get("affectedVersion") != null ? String.valueOf(body.get("affectedVersion")) : null);
    if (body.containsKey("fixedVersion")) i.setFixedVersion(body.get("fixedVersion") != null ? String.valueOf(body.get("fixedVersion")) : null);
    if (body.containsKey("stepsToReproduce")) i.setStepsToReproduce(body.get("stepsToReproduce") != null ? String.valueOf(body.get("stepsToReproduce")) : null);
    if (body.containsKey("expectedResult")) i.setExpectedResult(body.get("expectedResult") != null ? String.valueOf(body.get("expectedResult")) : null);
    if (body.containsKey("actualResult")) i.setActualResult(body.get("actualResult") != null ? String.valueOf(body.get("actualResult")) : null);
    if (body.containsKey("storyPoints") && body.get("storyPoints") != null) {
      i.setStoryPoints(Integer.parseInt(String.valueOf(body.get("storyPoints"))));
    }
    if (body.containsKey("labels") && body.get("labels") instanceof List<?> rawLabels) {
      List<String> names = rawLabels.stream().map(String::valueOf).toList();
      i.setLabels(resolveLabels(names));
    }
    issues.save(i);
    recordActivity(i.getId(), i.getProject().getId(), actor, "issue_updated", "updated " + i.getIssueKey());
  }

  private Set<Label> resolveLabels(List<String> names) {
    return names.stream()
        .map(String::trim)
        .filter(s -> !s.isBlank())
        .map(name -> labels.findByNameIgnoreCase(name).orElseGet(() -> {
          Label l = new Label();
          l.setName(name);
          return labels.save(l);
        }))
        .collect(Collectors.toSet());
  }

  private String nextIssueKey() {
    int maxNum = 1000;
    for (Issue existing : issues.findAll()) {
      Matcher m = KEY_NUM.matcher(existing.getIssueKey());
      if (m.find()) {
        maxNum = Math.max(maxNum, Integer.parseInt(m.group(1)));
      }
    }
    return "BUG-" + (maxNum + 1);
  }

  private void recordActivity(Long issueId, Long projectId, User actor, String action, String summary) {
    ActivityLog log = new ActivityLog();
    log.setIssueId(issueId);
    log.setProjectId(projectId);
    log.setActor(actor);
    log.setActionType(action);
    log.setSummary(summary);
    activities.save(log);
  }

  private Issue findByIdOrKey(String idOrKey) {
    try {
      long id = Long.parseLong(idOrKey);
      return issues.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Issue not found."));
    } catch (NumberFormatException ignored) {
      return issues.findByIssueKeyIgnoreCase(idOrKey)
          .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Issue not found."));
    }
  }
}
