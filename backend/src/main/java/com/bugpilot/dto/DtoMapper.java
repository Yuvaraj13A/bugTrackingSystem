package com.bugpilot.dto;

import com.bugpilot.model.*;
import java.util.*;

public final class DtoMapper {
  private DtoMapper() {}

  public static Map<String, Object> user(User u) {
    if (u == null) return null;
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", u.getId());
    map.put("name", u.getName());
    map.put("email", u.getEmail());
    map.put("role", u.getRole());
    map.put("department", u.getDepartment());
    map.put("title", u.getTitle());
    map.put("avatarUrl", u.getAvatarUrl());
    map.put("status", u.getStatus());
    map.put("timezone", u.getTimezone());
    map.put("createdAt", u.getCreatedAt() != null ? u.getCreatedAt().toString() : null);
    return map;
  }

  public static Map<String, Object> project(Project p, List<ProjectModule> modules, List<Issue> issues) {
    long total = issues.size();
    long resolved = issues.stream().filter(i -> "Resolved".equals(i.getStatus()) || "Closed".equals(i.getStatus())).count();
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", p.getId());
    map.put("name", p.getName());
    map.put("projectKey", p.getProjectKey());
    map.put("description", p.getDescription());
    map.put("ownerId", p.getOwner() != null ? p.getOwner().getId() : null);
    map.put("owner", user(p.getOwner()));
    map.put("memberIds", p.getMembers().stream().map(User::getId).toList());
    map.put("members", p.getMembers().stream().map(DtoMapper::user).toList());
    map.put("startDate", p.getStartDate().toString());
    map.put("targetDate", p.getTargetDate().toString());
    map.put("status", p.getStatus());
    map.put("color", p.getColor());
    map.put("modulesCount", modules.size());
    map.put("totalIssues", total);
    map.put("resolvedIssues", resolved);
    map.put("openIssues", total - resolved);
    map.put("completionPct", total > 0 ? Math.round((resolved * 100.0f) / total) : 0);
    return map;
  }

  public static Map<String, Object> module(ProjectModule m, List<Issue> issues) {
    long total = issues.size();
    long resolved = issues.stream().filter(i -> "Resolved".equals(i.getStatus()) || "Closed".equals(i.getStatus())).count();
    long critical = issues.stream().filter(i ->
        ("Critical".equals(i.getPriority()) || "Blocker".equals(i.getSeverity()))
            && !"Resolved".equals(i.getStatus()) && !"Closed".equals(i.getStatus())
    ).count();
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", m.getId());
    map.put("projectId", m.getProject().getId());
    map.put("project", Map.of(
        "id", m.getProject().getId(),
        "name", m.getProject().getName(),
        "projectKey", m.getProject().getProjectKey(),
        "color", m.getProject().getColor()
    ));
    map.put("name", m.getName());
    map.put("moduleKey", m.getModuleKey());
    map.put("description", m.getDescription());
    map.put("ownerId", m.getOwner() != null ? m.getOwner().getId() : null);
    map.put("owner", user(m.getOwner()));
    map.put("memberIds", m.getMembers().stream().map(User::getId).toList());
    map.put("members", m.getMembers().stream().map(DtoMapper::user).toList());
    map.put("startDate", m.getStartDate().toString());
    map.put("targetDate", m.getTargetDate().toString());
    map.put("status", m.getStatus());
    map.put("color", m.getColor());
    map.put("totalIssues", total);
    map.put("resolvedIssues", resolved);
    map.put("openIssues", total - resolved);
    map.put("criticalIssues", critical);
    map.put("completionPct", total > 0 ? Math.round((resolved * 100.0f) / total) : 0);
    return map;
  }

  public static Map<String, Object> issue(Issue i) {
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", i.getId());
    map.put("issueKey", i.getIssueKey());
    map.put("title", i.getTitle());
    map.put("description", i.getDescription());
    map.put("projectId", i.getProject().getId());
    map.put("project", Map.of(
        "id", i.getProject().getId(),
        "name", i.getProject().getName(),
        "projectKey", i.getProject().getProjectKey(),
        "color", i.getProject().getColor()
    ));
    map.put("moduleId", i.getModule() != null ? i.getModule().getId() : null);
    map.put("module", i.getModule() != null ? Map.of(
        "id", i.getModule().getId(),
        "name", i.getModule().getName(),
        "moduleKey", i.getModule().getModuleKey(),
        "color", i.getModule().getColor()
    ) : null);
    map.put("sprintId", i.getSprint() != null ? i.getSprint().getId() : null);
    map.put("sprint", i.getSprint() != null ? Map.of(
        "id", i.getSprint().getId(),
        "name", i.getSprint().getName(),
        "status", i.getSprint().getStatus()
    ) : null);
    map.put("issueType", i.getIssueType());
    map.put("priority", i.getPriority());
    map.put("severity", i.getSeverity());
    map.put("status", i.getStatus());
    map.put("assigneeId", i.getAssignee() != null ? i.getAssignee().getId() : null);
    map.put("assignee", user(i.getAssignee()));
    map.put("reporterId", i.getReporter().getId());
    map.put("reporter", user(i.getReporter()));
    map.put("dueDate", i.getDueDate() != null ? i.getDueDate().toString() : null);
    map.put("environment", i.getEnvironment());
    map.put("affectedVersion", i.getAffectedVersion());
    map.put("fixedVersion", i.getFixedVersion());
    map.put("stepsToReproduce", i.getStepsToReproduce());
    map.put("expectedResult", i.getExpectedResult());
    map.put("actualResult", i.getActualResult());
    map.put("storyPoints", i.getStoryPoints());
    map.put("reopenedCount", i.getReopenedCount());
    map.put("labels", i.getLabels().stream().map(Label::getName).toList());
    map.put("attachments", List.of());
    map.put("resolvedAt", i.getResolvedAt() != null ? i.getResolvedAt().toString() : null);
    map.put("createdAt", i.getCreatedAt().toString());
    map.put("updatedAt", i.getUpdatedAt().toString());
    return map;
  }

  public static Map<String, Object> sprint(Sprint s, List<Issue> sprintIssues) {
    int totalPoints = sprintIssues.stream().mapToInt(Issue::getStoryPoints).sum();
    List<Issue> completed = sprintIssues.stream()
        .filter(i -> "Resolved".equals(i.getStatus()) || "Closed".equals(i.getStatus()))
        .toList();
    int completedPoints = completed.stream().mapToInt(Issue::getStoryPoints).sum();
    int pct = sprintIssues.isEmpty() ? 0 : Math.round((completed.size() * 100.0f) / sprintIssues.size());

    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", s.getId());
    map.put("projectId", s.getProject().getId());
    map.put("project", Map.of(
        "id", s.getProject().getId(),
        "name", s.getProject().getName(),
        "projectKey", s.getProject().getProjectKey(),
        "color", s.getProject().getColor()
    ));
    map.put("name", s.getName());
    map.put("goal", s.getGoal() != null ? s.getGoal() : "");
    map.put("startDate", s.getStartDate().toString());
    map.put("endDate", s.getEndDate().toString());
    map.put("status", s.getStatus());
    map.put("issues", sprintIssues.stream().map(DtoMapper::issue).toList());
    map.put("totalIssues", sprintIssues.size());
    map.put("completedIssuesCount", completed.size());
    map.put("totalPoints", totalPoints);
    map.put("completedPoints", completedPoints);
    map.put("remainingPoints", Math.max(0, totalPoints - completedPoints));
    map.put("completionPct", pct);
    return map;
  }

  public static Map<String, Object> activity(ActivityLog a) {
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", a.getId());
    map.put("issueId", a.getIssueId());
    map.put("projectId", a.getProjectId());
    map.put("actor", user(a.getActor()));
    map.put("actionType", a.getActionType());
    map.put("summary", a.getSummary());
    map.put("createdAt", a.getCreatedAt().toString());
    return map;
  }

  public static Map<String, Object> notification(Notification n) {
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", n.getId());
    map.put("issueId", n.getIssueId());
    map.put("type", n.getType());
    map.put("title", n.getTitle());
    map.put("message", n.getMessage());
    map.put("isRead", n.isRead());
    map.put("createdAt", n.getCreatedAt().toString());
    return map;
  }

  public static Map<String, Object> settings(WorkspaceSettings s) {
    List<String> statuses = List.of("Open", "In Progress", "In Review", "Resolved", "Closed", "Reopened");
    if (s.getWorkflowStatuses() != null && !s.getWorkflowStatuses().isBlank()) {
      try {
        statuses = new com.fasterxml.jackson.databind.ObjectMapper().readValue(
            s.getWorkflowStatuses(),
            new com.fasterxml.jackson.core.type.TypeReference<List<String>>() {}
        );
      } catch (Exception ignored) {}
    }
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("workspaceName", s.getWorkspaceName());
    map.put("workspaceSlug", s.getWorkspaceSlug());
    map.put("defaultIssueType", s.getDefaultIssueType());
    map.put("defaultPriority", s.getDefaultPriority());
    map.put("defaultSeverity", s.getDefaultSeverity());
    map.put("defaultAssigneeRule", s.getDefaultAssigneeRule());
    map.put("issueKeyPrefix", s.getIssueKeyPrefix());
    map.put("requireReproSteps", s.isRequireReproSteps());
    map.put("autoCloseDays", s.getAutoCloseDays());
    map.put("workflowStatuses", statuses);
    map.put("notificationPreferences", Map.of(
        "assignedIssues", true,
        "statusChanges", true,
        "comments", true,
        "criticalAlerts", true,
        "dueDateReminders", false,
        "weeklyDigest", true
    ));
    return map;
  }
}
