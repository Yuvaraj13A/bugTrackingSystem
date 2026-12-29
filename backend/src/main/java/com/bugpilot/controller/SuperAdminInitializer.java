package com.bugpilot.config;

import com.bugpilot.model.User;
import com.bugpilot.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class SuperAdminInitializer implements ApplicationRunner {

  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final String email;
  private final String password;

  public SuperAdminInitializer(
      UserRepository users,
      PasswordEncoder encoder,
      @Value("${app.superadmin.email}") String email,
      @Value("${app.superadmin.password}") String password) {
    this.users = users;
    this.encoder = encoder;
    this.email = email.trim().toLowerCase();
    this.password = password;
  }

  @Override
  public void run(ApplicationArguments args) {
    User user = users.findByEmailIgnoreCase(email).orElseGet(User::new);
    user.setName("superadmin");
    user.setEmail(email);
    user.setPasswordHash(encoder.encode(password));
    user.setRole("SuperAdmin");
    user.setDepartment("Engineering");
    user.setTitle("SuperAdmin");
    user.setStatus("Active");
    users.save(user);
  }
}