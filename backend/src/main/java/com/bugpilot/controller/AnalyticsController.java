package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.Issue;
import com.bugpilot.model.Project;
import com.bugpilot.model.ProjectModule;
import com.bugpilot.model.User;
import com.bugpilot.repository.*;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AnalyticsController {
  private static final long DAY_SEC = 86_400L;
  private static final DateTimeFormatter SHORT_DATE = DateTimeFormatter.ofPattern("MMM d").withZone(ZoneOffset.UTC);

  private final IssueRepository issues;
  private final ProjectRepository projects;
  private final ModuleRepository modules;
  private final UserRepository users;
  private final LabelRepository labels;
  private final ActivityLogRepository activities;

  public AnalyticsController(
      IssueRepository issues, ProjectRepository projects, ModuleRepository modules,
      UserRepository users, LabelRepository labels, ActivityLogRepository activities
  ) {
    this.issues = issues;
    this.projects = projects;
    this.modules = modules;
    this.users = users;
    this.labels = labels;
    this.activities = activities;
  }

  @GetMapping("/health")
  public Map<String, Object> health() {
    return Map.of("status", "ok", "service", "BugPilot Spring Boot API", "dbMode", "mysql");
  }

  @GetMapping("/labels")
  public Map<String, Object> listLabels() {
    return Map.of("labels", labels.findAll());
  }

  @GetMapping("/search")
  public Map<String, Object> search(@RequestParam(defaultValue = "") String q) {
    String term = q.trim().toLowerCase();
    if (term.isBlank()) return Map.of("issues", List.of(), "projects", List.of(), "modules", List.of());

    var matchedIssues = issues.findAll().stream()
        .filter(i -> {
          String modInfo = i.getModule() != null ? i.getModule().getName() + " " + i.getModule().getModuleKey() : "";
          return (i.getIssueKey() + " " + i.getTitle() + " " + modInfo).toLowerCase().contains(term);
        })
        .limit(8)
        .map(DtoMapper::issue)
        .toList();

    var matchedProjects = projects.findAll().stream()
        .filter(p -> (p.getName() + " " + p.getProjectKey()).toLowerCase().contains(term))
        .limit(6)
        .map(p -> DtoMapper.project(p, modules.findByProjectIdOrderByNameAsc(p.getId()), issues.findByProjectIdOrderByCreatedAtDesc(p.getId())))
        .toList();

    var matchedModules = modules.findAll().stream()
        .filter(m -> (m.getName() + " " + m.getModuleKey()).toLowerCase().contains(term))
        .limit(6)
        .map(m -> DtoMapper.module(m, issues.findByModuleIdOrderByCreatedAtDesc(m.getId())))
        .toList();

    return Map.of("issues", matchedIssues, "projects", matchedProjects, "modules", matchedModules);
  }

  @GetMapping("/dashboard")
  public Map<String, Object> dashboard(
      @RequestParam(required = false) Long projectId,
      @RequestParam(required = false) Long moduleId,
      @AuthenticationPrincipal User user
  ) {
    List<Issue> all = issues.findAll();
    List<Issue> scoped = all.stream()
        .filter(i -> projectId == null || Objects.equals(i.getProject().getId(), projectId))
        .filter(i -> moduleId == null || (i.getModule() != null && Objects.equals(i.getModule().getId(), moduleId)))
        .toList();

    long open = scoped.stream().filter(i -> "Open".equals(i.getStatus()) || "Reopened".equals(i.getStatus())).count();
    long inProg = scoped.stream().filter(i -> "In Progress".equals(i.getStatus()) || "In Review".equals(i.getStatus())).count();
    long resolved = scoped.stream().filter(i -> isResolved(i.getStatus())).count();
    long critical = scoped.stream().filter(i -> ("Critical".equals(i.getPriority()) || "Blocker".equals(i.getSeverity()))
        && !isResolved(i.getStatus())).count();

    List<Project> allProjects = projects.findAllByOrderByCreatedAtDesc();
    var byProject = allProjects.stream().map(p -> {
      var pIssues = scoped.stream().filter(i -> Objects.equals(i.getProject().getId(), p.getId())).toList();
      long pRes = pIssues.stream().filter(i -> isResolved(i.getStatus())).count();
      return Map.of(
          "id", p.getId(), "name", p.getProjectKey(), "fullName", p.getName(),
          "open", pIssues.size() - pRes, "resolved", pRes, "total", pIssues.size()
      );
    }).toList();

    List<ProjectModule> scopedModules = (projectId != null
        ? modules.findByProjectIdOrderByNameAsc(projectId)
        : modules.findAllByOrderByProjectIdAscNameAsc()).stream()
        .filter(m -> moduleId == null || Objects.equals(m.getId(), moduleId))
        .toList();
    var byModule = scopedModules.stream().map(m -> {
      var mIssues = scoped.stream().filter(i -> i.getModule() != null && Objects.equals(i.getModule().getId(), m.getId())).toList();
      long mRes = mIssues.stream().filter(i -> isResolved(i.getStatus())).count();
      long mCrit = mIssues.stream().filter(i -> ("Critical".equals(i.getPriority()) || "Blocker".equals(i.getSeverity())) && !isResolved(i.getStatus())).count();
      return Map.of(
          "id", m.getId(), "name", m.getModuleKey(), "fullName", m.getName(),
          "projectKey", m.getProject().getProjectKey(), "color", m.getColor(),
          "open", mIssues.size() - mRes, "resolved", mRes, "critical", mCrit, "total", mIssues.size()
      );
    }).toList();

    var workload = users.findAll().stream()
        .filter(u -> !"Viewer".equals(u.getRole()))
        .map(u -> {
          var assigned = scoped.stream().filter(i -> i.getAssignee() != null && Objects.equals(i.getAssignee().getId(), u.getId())).toList();
          long uRes = assigned.stream().filter(i -> isResolved(i.getStatus())).count();
          return Map.of(
              "name", u.getName().split(" ")[0], "fullName", u.getName(),
              "active", assigned.size() - uRes, "resolved", uRes
          );
        })
        .filter(w -> ((Long) w.get("active")) + ((Long) w.get("resolved")) > 0)
        .toList();

    Instant now = Instant.now();
    long recent = scoped.stream().filter(i -> i.getCreatedAt().isAfter(now.minusSeconds(21 * DAY_SEC))).count();
    long prev = scoped.stream().filter(i -> i.getCreatedAt().isAfter(now.minusSeconds(42 * DAY_SEC)) && i.getCreatedAt().isBefore(now.minusSeconds(21 * DAY_SEC))).count();
    int delta = prev > 0 ? Math.round(((recent - prev) * 100.0f) / prev) : 0;

    return Map.of(
        "summary", Map.of(
            "totalIssues", Map.of("count", scoped.size(), "delta", delta),
            "openIssues", Map.of("count", open, "delta", open > 6 ? -8 : 4),
            "inProgressIssues", Map.of("count", inProg, "delta", 14),
            "resolvedIssues", Map.of("count", resolved, "delta", 18),
            "criticalBugs", Map.of("count", critical, "delta", critical > 2 ? 12 : -20)
        ),
        "charts", Map.of(
            "trend", buildWeeklyTrend(scoped, 6),
            "bySeverity", groupCount(scoped, Issue::getSeverity, List.of("Blocker", "Critical", "Major", "Minor", "Trivial")),
            "byStatus", groupCount(scoped, Issue::getStatus, List.of("Open", "In Progress", "In Review", "Resolved", "Closed", "Reopened")),
            "byProject", byProject,
            "byModule", byModule,
            "workload", workload
        ),
        "recentActivity", activities.findTop20ByOrderByCreatedAtDesc().stream().limit(12).map(DtoMapper::activity).toList(),
        "myTasks", scoped.stream()
            .filter(i -> i.getAssignee() != null && Objects.equals(i.getAssignee().getId(), user.getId()) && !"Closed".equals(i.getStatus()))
            .limit(6)
            .map(DtoMapper::issue)
            .toList()
    );
  }

  @GetMapping("/reports")
  public Map<String, Object> reports(
      @RequestParam(required = false) Long projectId,
      @RequestParam(required = false) Long moduleId,
      @RequestParam(required = false, defaultValue = "90") int rangeDays
  ) {
    Instant cutoff = Instant.now().minusSeconds((long) Math.max(1, rangeDays) * DAY_SEC);
    List<Issue> scoped = issues.findAll().stream()
        .filter(i -> projectId == null || Objects.equals(i.getProject().getId(), projectId))
        .filter(i -> moduleId == null || (i.getModule() != null && Objects.equals(i.getModule().getId(), moduleId)))
        .filter(i -> !i.getCreatedAt().isBefore(cutoff))
        .toList();

    long openCount = scoped.stream().filter(i -> !isResolved(i.getStatus())).count();
    long resolvedCount = scoped.size() - openCount;
    long reopenedCount = scoped.stream().filter(i -> i.getReopenedCount() > 0 || "Reopened".equals(i.getStatus())).count();
    int reopenedPct = scoped.isEmpty() ? 0 : Math.round((reopenedCount * 100.0f) / scoped.size());
    double avgResolutionDays = avgDays(scoped.stream().filter(i -> i.getResolvedAt() != null).toList());

    int weeks = rangeDays <= 14 ? 4 : rangeDays <= 30 ? 5 : 7;

    var byProject = projects.findAllByOrderByCreatedAtDesc().stream()
        .filter(p -> projectId == null || Objects.equals(p.getId(), projectId))
        .map(p -> {
          var pIssues = scoped.stream().filter(i -> Objects.equals(i.getProject().getId(), p.getId())).toList();
          long pRes = pIssues.stream().filter(i -> isResolved(i.getStatus())).count();
          return Map.of(
              "id", p.getId(), "name", p.getProjectKey(), "fullName", p.getName(),
              "open", pIssues.size() - pRes, "resolved", pRes, "total", pIssues.size()
          );
        }).toList();

    var scopedModules = (projectId != null
        ? modules.findByProjectIdOrderByNameAsc(projectId)
        : modules.findAllByOrderByProjectIdAscNameAsc()).stream()
        .filter(m -> moduleId == null || Objects.equals(m.getId(), moduleId))
        .toList();

    var byModule = scopedModules.stream().map(m -> {
      var mIssues = scoped.stream().filter(i -> i.getModule() != null && Objects.equals(i.getModule().getId(), m.getId())).toList();
      long mRes = mIssues.stream().filter(i -> isResolved(i.getStatus())).count();
      return Map.of(
          "id", m.getId(), "name", m.getModuleKey(), "fullName", m.getName(),
          "projectKey", m.getProject().getProjectKey(),
          "open", mIssues.size() - mRes, "resolved", mRes, "total", mIssues.size()
      );
    }).toList();

    var moduleBreakdown = scopedModules.stream().map(m -> {
      var mIssues = scoped.stream().filter(i -> i.getModule() != null && Objects.equals(i.getModule().getId(), m.getId())).toList();
      var mResolved = mIssues.stream().filter(i -> isResolved(i.getStatus())).toList();
      long mCrit = mIssues.stream().filter(i -> ("Critical".equals(i.getPriority()) || "Blocker".equals(i.getSeverity())) && !isResolved(i.getStatus())).count();
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("id", m.getId());
      row.put("name", m.getName());
      row.put("moduleKey", m.getModuleKey());
      row.put("color", m.getColor());
      row.put("status", m.getStatus());
      row.put("project", Map.of("id", m.getProject().getId(), "name", m.getProject().getName(), "projectKey", m.getProject().getProjectKey()));
      row.put("owner", DtoMapper.user(m.getOwner()));
      row.put("membersCount", m.getMembers().size());
      row.put("total", mIssues.size());
      row.put("open", mIssues.size() - mResolved.size());
      row.put("resolved", mResolved.size());
      row.put("critical", mCrit);
      row.put("completionPct", mIssues.isEmpty() ? 0 : Math.round((mResolved.size() * 100.0f) / mIssues.size()));
      row.put("avgDays", mResolved.isEmpty() ? null : avgDays(mResolved));
      return row;
    }).toList();

    var teamPerformance = users.findAll().stream()
        .filter(u -> !"Viewer".equals(u.getRole()))
        .map(u -> {
          var assigned = scoped.stream().filter(i -> i.getAssignee() != null && Objects.equals(i.getAssignee().getId(), u.getId())).toList();
          var resolvedList = assigned.stream().filter(i -> isResolved(i.getStatus())).toList();
          Map<String, Object> row = new LinkedHashMap<>();
          row.put("id", u.getId());
          row.put("name", u.getName());
          row.put("role", u.getRole());
          row.put("avatarUrl", u.getAvatarUrl());
          row.put("assigned", assigned.size());
          row.put("resolved", resolvedList.size());
          row.put("open", assigned.size() - resolvedList.size());
          row.put("avgDays", resolvedList.isEmpty() ? null : avgDays(resolvedList));
          row.put("resolutionRate", assigned.isEmpty() ? 0 : Math.round((resolvedList.size() * 100.0f) / assigned.size()));
          return row;
        })
        .filter(r -> ((Integer) r.get("assigned")) > 0)
        .toList();

    return Map.of(
        "metrics", Map.of(
            "totalIssues", scoped.size(),
            "openCount", openCount,
            "resolvedCount", resolvedCount,
            "avgResolutionDays", avgResolutionDays,
            "reopenedPct", reopenedPct,
            "reopenedCount", reopenedCount
        ),
        "charts", Map.of(
            "trend", buildWeeklyTrend(scoped, weeks),
            "openVsResolved", List.of(
                Map.of("name", "Open & Active", "value", openCount),
                Map.of("name", "Resolved & Closed", "value", resolvedCount)
            ),
            "bySeverity", groupCount(scoped, Issue::getSeverity, List.of("Blocker", "Critical", "Major", "Minor", "Trivial")),
            "byPriority", groupCount(scoped, Issue::getPriority, List.of("Critical", "High", "Medium", "Low")),
            "byType", groupCount(scoped, Issue::getIssueType, List.of("Bug", "Feature", "Task", "Improvement")),
            "byProject", byProject,
            "byModule", byModule
        ),
        "moduleBreakdown", moduleBreakdown,
        "teamPerformance", teamPerformance
    );
  }

  private boolean isResolved(String status) {
    return "Resolved".equals(status) || "Closed".equals(status);
  }

  private double avgDays(List<Issue> list) {
    if (list.isEmpty()) return 0.0;
    double total = list.stream().mapToDouble(i -> {
      Instant end = i.getResolvedAt() != null ? i.getResolvedAt() : Instant.now();
      return Math.max(0.2, Duration.between(i.getCreatedAt(), end).toHours() / 24.0);
    }).sum();
    return Math.round((total / list.size()) * 10.0) / 10.0;
  }

  private List<Map<String, Object>> buildWeeklyTrend(List<Issue> items, int weeks) {
    Instant now = Instant.now();
    List<Map<String, Object>> buckets = new ArrayList<>();
    for (int i = weeks - 1; i >= 0; i--) {
      Instant start = now.minusSeconds((long) (i + 1) * 7 * DAY_SEC);
      Instant end = now.minusSeconds((long) i * 7 * DAY_SEC);
      long created = items.stream().filter(it -> !it.getCreatedAt().isBefore(start) && it.getCreatedAt().isBefore(end)).count();
      long resolved = items.stream().filter(it -> it.getResolvedAt() != null && !it.getResolvedAt().isBefore(start) && it.getResolvedAt().isBefore(end)).count();
      buckets.add(Map.of("label", SHORT_DATE.format(end), "created", created, "resolved", resolved));
    }
    return buckets;
  }

  private List<Map<String, Object>> groupCount(List<Issue> items, java.util.function.Function<Issue, String> fn, List<String> order) {
    Map<String, Long> counts = new LinkedHashMap<>();
    order.forEach(k -> counts.put(k, 0L));
    for (Issue it : items) {
      String key = Optional.ofNullable(fn.apply(it)).orElse("Unknown");
      counts.put(key, counts.getOrDefault(key, 0L) + 1);
    }
    return counts.entrySet().stream()
        .map(e -> Map.<String, Object>of("name", e.getKey(), "value", e.getValue()))
        .toList();
  }
}
