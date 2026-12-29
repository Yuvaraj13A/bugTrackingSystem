package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.WorkspaceSettings;
import com.bugpilot.repository.WorkspaceSettingsRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {
  private final WorkspaceSettingsRepository settingsRepo;
  private final ObjectMapper mapper = new ObjectMapper();

  public SettingsController(WorkspaceSettingsRepository settingsRepo) {
    this.settingsRepo = settingsRepo;
  }

  @GetMapping
  public Map<String, Object> get() {
    WorkspaceSettings s = settingsRepo.findById(1L).orElseGet(() -> settingsRepo.save(new WorkspaceSettings()));
    return Map.of("settings", DtoMapper.settings(s));
  }

  @PatchMapping
  public Map<String, Object> update(@RequestBody Map<String, Object> body) {
    WorkspaceSettings s = settingsRepo.findById(1L).orElseGet(WorkspaceSettings::new);
    if (body.containsKey("workspaceName")) s.setWorkspaceName(String.valueOf(body.get("workspaceName")));
    if (body.containsKey("workspaceSlug")) s.setWorkspaceSlug(String.valueOf(body.get("workspaceSlug")));
    if (body.containsKey("defaultIssueType")) s.setDefaultIssueType(String.valueOf(body.get("defaultIssueType")));
    if (body.containsKey("defaultPriority")) s.setDefaultPriority(String.valueOf(body.get("defaultPriority")));
    if (body.containsKey("defaultSeverity")) s.setDefaultSeverity(String.valueOf(body.get("defaultSeverity")));
    if (body.containsKey("defaultAssigneeRule")) s.setDefaultAssigneeRule(String.valueOf(body.get("defaultAssigneeRule")));
    if (body.containsKey("issueKeyPrefix")) s.setIssueKeyPrefix(String.valueOf(body.get("issueKeyPrefix")).toUpperCase());
    if (body.containsKey("requireReproSteps")) s.setRequireReproSteps(Boolean.parseBoolean(String.valueOf(body.get("requireReproSteps"))));
    if (body.containsKey("autoCloseDays")) s.setAutoCloseDays(Integer.parseInt(String.valueOf(body.get("autoCloseDays"))));
    if (body.containsKey("workflowStatuses") && body.get("workflowStatuses") instanceof List<?>) {
      try {
        s.setWorkflowStatuses(mapper.writeValueAsString(body.get("workflowStatuses")));
      } catch (Exception ignored) {}
    }
    s.setUpdatedAt(Instant.now());
    settingsRepo.save(s);
    return Map.of("settings", DtoMapper.settings(s));
  }
}
