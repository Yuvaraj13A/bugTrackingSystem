package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.Issue;
import com.bugpilot.model.User;
import com.bugpilot.repository.IssueRepository;
import com.bugpilot.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import java.security.SecureRandom;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/users")
public class UserController {
  private final UserRepository users;
  private final IssueRepository issues;
  private final PasswordEncoder encoder;
  private final SecureRandom random = new SecureRandom();

  public record InviteUserReq(
      @NotBlank String name,
      @Email @NotBlank String email,
      String role,
      String department,
      String title,
      String status
  ) {}

  public UserController(UserRepository users, IssueRepository issues, PasswordEncoder encoder) {
    this.users = users;
    this.issues = issues;
    this.encoder = encoder;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(required = false, defaultValue = "") String search,
      @RequestParam(required = false, defaultValue = "") String role,
      @RequestParam(required = false, defaultValue = "") String status
  ) {
    String q = search.trim().toLowerCase();
    List<Issue> allIssues = issues.findAll();

    var list = users.findAll().stream()
        .filter(u -> role.isBlank() || role.equals(u.getRole()))
        .filter(u -> status.isBlank() || status.equals(u.getStatus()))
        .filter(u -> q.isBlank() || (u.getName() + " " + u.getEmail() + " " + Optional.ofNullable(u.getDepartment()).orElse("") + " " + Optional.ofNullable(u.getTitle()).orElse("")).toLowerCase().contains(q))
        .sorted(Comparator.comparing(User::getName, String.CASE_INSENSITIVE_ORDER))
        .map(u -> {
          var assigned = allIssues.stream()
              .filter(i -> i.getAssignee() != null && Objects.equals(i.getAssignee().getId(), u.getId()))
              .toList();
          long resolved = assigned.stream()
              .filter(i -> "Resolved".equals(i.getStatus()) || "Closed".equals(i.getStatus()))
              .count();
          Map<String, Object> dto = new LinkedHashMap<>(DtoMapper.user(u));
          dto.put("assignedCount", assigned.size());
          dto.put("resolvedCount", resolved);
          dto.put("activeCount", assigned.size() - resolved);
          return dto;
        })
        .toList();
    return Map.of("users", list);
  }

  @PostMapping("/invite")
  public ResponseEntity<Map<String, Object>> invite(@Valid @RequestBody InviteUserReq req) {
    String normalized = req.email().trim().toLowerCase();
    if (users.existsByEmailIgnoreCase(normalized)) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "A user with this email already exists.");
    }
    byte[] raw = new byte[24];
    random.nextBytes(raw);
    String tempPassword = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);

    User u = new User();
    u.setName(req.name().trim());
    u.setEmail(normalized);
    u.setPasswordHash(encoder.encode(tempPassword));
    u.setRole(req.role() != null && !req.role().isBlank() ? req.role() : "Developer");
    u.setDepartment(req.department() != null && !req.department().isBlank() ? req.department() : "Engineering");
    u.setTitle(req.title() != null && !req.title().isBlank() ? req.title() : u.getRole());
    u.setStatus(req.status() != null && !req.status().isBlank() ? req.status() : "Invited");
    users.save(u);

    Map<String, Object> dto = new LinkedHashMap<>(DtoMapper.user(u));
    dto.put("assignedCount", 0);
    dto.put("resolvedCount", 0);
    dto.put("activeCount", 0);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("user", dto));
  }

  @PatchMapping("/{id}")
  public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
    User u = users.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
    if (body.containsKey("name")) u.setName(String.valueOf(body.get("name")).trim());
    if (body.containsKey("email")) u.setEmail(String.valueOf(body.get("email")).trim().toLowerCase());
    if (body.containsKey("role")) u.setRole(String.valueOf(body.get("role")));
    if (body.containsKey("department")) u.setDepartment(String.valueOf(body.get("department")));
    if (body.containsKey("title")) u.setTitle(String.valueOf(body.get("title")));
    if (body.containsKey("status")) u.setStatus(String.valueOf(body.get("status")));
    if (body.containsKey("timezone")) u.setTimezone(String.valueOf(body.get("timezone")));
    users.save(u);
    return Map.of("user", DtoMapper.user(u));
  }

  @DeleteMapping("/{id}")
  public Map<String, Object> delete(@PathVariable Long id) {
    User u = users.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));
    issues.findAll().stream()
        .filter(i -> i.getAssignee() != null && Objects.equals(i.getAssignee().getId(), id))
        .forEach(i -> {
          i.setAssignee(null);
          issues.save(i);
        });
    users.delete(u);
    return Map.of("ok", true);
  }
}
