package com.bugpilot.security;

import com.bugpilot.model.User;
import com.bugpilot.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {
  private final JwtService jwtService;
  private final UserRepository userRepository;
  private final String cookieName;

  public JwtAuthFilter(
      JwtService jwtService,
      UserRepository userRepository,
      @Value("${app.jwt.cookie-name:bugpilot_token}") String cookieName
  ) {
    this.jwtService = jwtService;
    this.userRepository = userRepository;
    this.cookieName = cookieName;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request,
      HttpServletResponse response,
      FilterChain chain
  ) throws ServletException, IOException {
    String token = extractToken(request);
    if (token != null) {
      try {
        Claims claims = jwtService.parseToken(token);
        Long userId = Long.parseLong(claims.getSubject());
        User user = userRepository.findById(userId).orElse(null);
        if (user != null) {
          String roleAuthority = "ROLE_" + user.getRole().toUpperCase(Locale.ROOT).replace(" ", "_");
          var auth = new UsernamePasswordAuthenticationToken(
              user,
              null,
              List.of(new SimpleGrantedAuthority(roleAuthority))
          );
          SecurityContextHolder.getContext().setAuthentication(auth);
        }
      } catch (Exception ignored) {
        SecurityContextHolder.clearContext();
      }
    }
    chain.doFilter(request, response);
  }

  private String extractToken(HttpServletRequest request) {
    String header = request.getHeader("Authorization");
    if (header != null && header.startsWith("Bearer ")) {
      return header.substring(7).trim();
    }
    if (request.getCookies() != null) {
      for (Cookie c : request.getCookies()) {
        if (cookieName.equals(c.getName())) {
          return c.getValue();
        }
      }
    }
    return null;
  }
}
