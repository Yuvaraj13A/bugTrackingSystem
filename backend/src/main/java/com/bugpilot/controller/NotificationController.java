package com.bugpilot.controller;

import com.bugpilot.dto.DtoMapper;
import com.bugpilot.model.Notification;
import com.bugpilot.model.User;
import com.bugpilot.repository.NotificationRepository;
import java.util.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
  private final NotificationRepository notifications;

  public NotificationController(NotificationRepository notifications) {
    this.notifications = notifications;
  }

  @GetMapping
  public Map<String, Object> list(@AuthenticationPrincipal User user) {
    List<Notification> list = notifications.findByUserIdOrderByCreatedAtDesc(user.getId());
    long unread = list.stream().filter(n -> !n.isRead()).count();
    return Map.of(
        "notifications", list.stream().map(DtoMapper::notification).toList(),
        "unreadCount", unread
    );
  }

  @PatchMapping("/{id}/read")
  public Map<String, Object> markRead(@PathVariable Long id, @AuthenticationPrincipal User user) {
    notifications.findById(id).ifPresent(n -> {
      if (Objects.equals(n.getUser().getId(), user.getId())) {
        n.setRead(true);
        notifications.save(n);
      }
    });
    return Map.of("ok", true);
  }

  @PatchMapping("/read-all")
  public Map<String, Object> markAllRead(@AuthenticationPrincipal User user) {
    List<Notification> list = notifications.findByUserIdOrderByCreatedAtDesc(user.getId());
    list.stream().filter(n -> !n.isRead()).forEach(n -> {
      n.setRead(true);
      notifications.save(n);
    });
    return Map.of("ok", true);
  }
}
