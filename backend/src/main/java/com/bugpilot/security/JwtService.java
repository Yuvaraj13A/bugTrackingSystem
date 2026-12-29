package com.bugpilot.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
  private final SecretKey key;
  private final long expirationMs;

  public JwtService(
      @Value("${app.jwt.secret:}") String configuredSecret,
      @Value("${app.jwt.expiration-ms:604800000}") long expirationMs
  ) {
    this.expirationMs = expirationMs;
    byte[] keyBytes;
    if (configuredSecret != null && configuredSecret.trim().length() >= 32) {
      keyBytes = configuredSecret.trim().getBytes(StandardCharsets.UTF_8);
    } else {
      byte[] random = new byte[32];
      new SecureRandom().nextBytes(random);
      keyBytes = Base64.getEncoder().encode(random);
    }
    this.key = Keys.hmacShaKeyFor(keyBytes);
  }

  public String generateToken(Long userId, String email, String role) {
    Date now = new Date();
    return Jwts.builder()
        .subject(String.valueOf(userId))
        .claim("email", email)
        .claim("role", role)
        .issuedAt(now)
        .expiration(new Date(now.getTime() + expirationMs))
        .signWith(key)
        .compact();
  }

  public Claims parseToken(String token) {
    return Jwts.parser()
        .verifyWith(key)
        .build()
        .parseSignedClaims(token)
        .getPayload();
  }
}
