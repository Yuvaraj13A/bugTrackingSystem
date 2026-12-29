package com.bugpilot.config;

import com.bugpilot.model.Role;
import com.bugpilot.repository.RoleRepository;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class RoleInitializer implements ApplicationRunner {
  private final RoleRepository roles;

  public RoleInitializer(RoleRepository roles) {
    this.roles = roles;
  }

  @Override
  public void run(ApplicationArguments args) {
    for (String name : List.of("SuperAdmin", "Admin", "Project Manager", "Developer", "Tester")) {
      if (!roles.existsByNameIgnoreCase(name)) {
        Role role = new Role();
        role.setName(name);
        role.setSystemRole(true);
        roles.save(role);
      }
    }
  }
}