package com.bugpilot.security;

import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {
  private final JwtAuthFilter jwtAuthFilter;
  private final String allowedOrigins;

  public SecurityConfig(
      JwtAuthFilter jwtAuthFilter,
      @Value("${app.cors.allowed-origins:http://localhost:3000,http://localhost:5173}") String allowedOrigins
  ) {
    this.jwtAuthFilter = jwtAuthFilter;
    this.allowedOrigins = allowedOrigins;
  }

  @Bean
  public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
    return http
        .csrf(csrf -> csrf.disable())
        .cors(cors -> cors.configurationSource(corsConfigurationSource()))
        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
              .authorizeHttpRequests(auth -> auth
    .requestMatchers("/api/health", "/api/auth/login", "/api/auth/status", "/api/auth/demo-accounts", "/api/auth/logout").permitAll()
    .requestMatchers(HttpMethod.POST, "/api/projects/**", "/api/modules/**", "/api/sprints/**").hasAnyRole("SUPERADMIN", "ADMIN", "PROJECT_MANAGER")
    .requestMatchers(HttpMethod.PATCH, "/api/projects/**", "/api/modules/**", "/api/sprints/**", "/api/settings/**").hasAnyRole("SUPERADMIN", "ADMIN", "PROJECT_MANAGER")
    .requestMatchers(HttpMethod.DELETE, "/api/projects/**", "/api/modules/**", "/api/sprints/**").hasAnyRole("SUPERADMIN", "ADMIN")
    .requestMatchers("/api/roles/**").hasAnyRole("SUPERADMIN", "ADMIN")
    .requestMatchers(HttpMethod.POST, "/api/users/**").hasAnyRole("SUPERADMIN", "ADMIN")
    .requestMatchers(HttpMethod.PATCH, "/api/users/**").hasAnyRole("SUPERADMIN", "ADMIN")
    .requestMatchers(HttpMethod.DELETE, "/api/users/**").hasAnyRole("SUPERADMIN", "ADMIN")
    .requestMatchers(HttpMethod.DELETE, "/api/issues/*/comments/*").hasAnyRole("SUPERADMIN", "ADMIN", "PROJECT_MANAGER", "DEVELOPER", "TESTER")
    .requestMatchers(HttpMethod.DELETE, "/api/issues/**").hasAnyRole("SUPERADMIN", "ADMIN", "PROJECT_MANAGER")
    .requestMatchers(HttpMethod.POST, "/api/issues/**").hasAnyRole("SUPERADMIN", "ADMIN", "PROJECT_MANAGER", "DEVELOPER", "TESTER")
    .requestMatchers(HttpMethod.PATCH, "/api/issues/**").hasAnyRole("SUPERADMIN", "ADMIN", "PROJECT_MANAGER", "DEVELOPER", "TESTER")
    .anyRequest().authenticated()
)
        .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
        .build();
  }

  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(10);
  }

  @Bean
  public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration cfg = new CorsConfiguration();
    cfg.setAllowedOrigins(Arrays.stream(allowedOrigins.split(",")).map(String::trim).toList());
    cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    cfg.setAllowedHeaders(List.of("Content-Type", "Authorization", "X-Requested-With"));
    cfg.setAllowCredentials(true);
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", cfg);
    return source;
  }
}
