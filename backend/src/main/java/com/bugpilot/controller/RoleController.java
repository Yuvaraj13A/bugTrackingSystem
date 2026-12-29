package com.bugpilot.controller;

import com.bugpilot.model.Role;
import com.bugpilot.model.User;
import com.bugpilot.repository.RoleRepository;
import com.bugpilot.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/roles")
public class RoleController {
  private final RoleRepository roles;
  private final UserRepository users;

  public record RoleReq(@NotBlank @Size(max = 60) String name, @Size(max = 255) String description) {}

  public RoleController(RoleRepository roles, UserRepository users) {
    this.roles = roles;
    this.users = users;
  }

  @GetMapping
  public Map<String, Object> list() {
    return Map.of("roles", roles.findAll());
  }

  @GetMapping("/{id}")
  public Map<String, Object> get(@PathVariable Long id) {
    return Map.of("role", find(id));
  }

  @PostMapping
  public ResponseEntity<Map<String, Object>> create(
      @AuthenticationPrincipal User caller, @Valid @RequestBody RoleReq req) {
    requireRoleManager(caller);
    String name = req.name().trim();
    requireUnused(name);
    Role role = new Role();
    role.setName(name);
    role.setDescription(req.description());
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("role", roles.save(role)));
  }

  @PutMapping("/{id}")
  @Transactional
  public Map<String, Object> update(
      @AuthenticationPrincipal User caller, @PathVariable Long id, @Valid @RequestBody RoleReq req) {
    requireRoleManager(caller);
    Role role = find(id);
    String oldName = role.getName();
    String newName = req.name().trim();

    if (!oldName.equals(newName)) {
      if (role.isSystemRole()) {
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Built-in roles cannot be renamed.");
      }
      if (!oldName.equalsIgnoreCase(newName)) requireUnused(newName);
      // Users store the role name, so move them to the new name
      users.findAll().stream()
          .filter(u -> oldName.equals(u.getRole()))
          .forEach(u -> {
            u.setRole(newName);
            users.save(u);
          });
      role.setName(newName);
    }
    role.setDescription(req.description());
    return Map.of("role", roles.save(role));
  }

  @DeleteMapping("/{id}")
  public Map<String, Object> delete(@AuthenticationPrincipal User caller, @PathVariable Long id) {
    requireRoleManager(caller);
    Role role = find(id);
    if (role.isSystemRole()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Built-in roles cannot be deleted.");
    }
    if (users.findAll().stream().anyMatch(u -> role.getName().equals(u.getRole()))) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Role is assigned to users.");
    }
    roles.delete(role);
    return Map.of("ok", true);
  }

  private Role find(Long id) {
    return roles.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found."));
  }

  private void requireUnused(String name) {
    if (roles.existsByNameIgnoreCase(name)) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Role already exists.");
    }
  }

  private void requireRoleManager(User caller) {
    if (caller == null || (!"SuperAdmin".equals(caller.getRole()) && !"Admin".equals(caller.getRole()))) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admin or superadmin can manage roles.");
    }
  }
}