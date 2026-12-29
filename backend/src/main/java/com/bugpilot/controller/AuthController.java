package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.User;
import com.bugpilot.repository.UserRepository;
import com.bugpilot.security.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  private final UserRepository users;
  private final PasswordEncoder encoder;
  private final JwtService jwt;
  private final String cookieName;

  public record LoginReq(@Email @NotBlank String email, @NotBlank String password) {}

  public AuthController(
      UserRepository users,
      PasswordEncoder encoder,
      JwtService jwt,
      @Value("${app.jwt.cookie-name:bugpilot_token}") String cookieName
  ) {
    this.users = users;
    this.encoder = encoder;
    this.jwt = jwt;
    this.cookieName = cookieName;
  }

  @GetMapping("/status")
  public Map<String, Object> status() {
    return Map.of("demoAvailable", false, "dbMode", "mysql", "needsBootstrap", users.count() == 0);
  }

  @GetMapping("/demo-accounts")
  public Map<String, Object> demoAccounts() {
    return Map.of("accounts", java.util.List.of());
  }

  @GetMapping("/me")
  public Map<String, Object> me(@AuthenticationPrincipal User user) {
    return Map.of("user", DtoMapper.user(user), "demoAvailable", false, "dbMode", "mysql");
  }

  @PostMapping("/login")
  public Map<String, Object> login(@Valid @RequestBody LoginReq req, HttpServletResponse res) {
    User user = users.findByEmailIgnoreCase(req.email().trim())
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));
    if (!encoder.matches(req.password(), user.getPasswordHash())) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
    }
    String token = jwt.generateToken(user.getId(), user.getEmail(), user.getRole());
    addCookie(res, token, 7 * 24 * 60 * 60);
    return Map.of("user", DtoMapper.user(user), "token", token);
  }

  @PostMapping("/logout")
  public Map<String, Object> logout(HttpServletResponse res) {
    addCookie(res, "", 0);
    return Map.of("ok", true);
  }

  private void addCookie(HttpServletResponse res, String value, long maxAgeSec) {
    ResponseCookie cookie = ResponseCookie.from(cookieName, value)
        .httpOnly(true)
        .secure(true)
        .sameSite("None")
        .path("/")
        .maxAge(maxAgeSec)
        .build();
    res.addHeader("Set-Cookie", cookie.toString());
  }
}
