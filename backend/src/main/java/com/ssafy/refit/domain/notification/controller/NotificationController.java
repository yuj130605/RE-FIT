package com.ssafy.refit.domain.notification.controller;

import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.notification.dto.NotificationResponse;
import com.ssafy.refit.domain.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * 알림 컨트롤러
 */
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    /**
     * 알림 목록 조회
     */
    @GetMapping
    public ResponseEntity<PageResponse<NotificationResponse>> getNotifications(
            @AuthenticationPrincipal String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int limit) {

        Pageable pageable = PageRequest.of(page, limit);
        PageResponse<NotificationResponse> notifications = notificationService.getNotifications(
                Integer.parseInt(userId), pageable);

        return ResponseEntity.ok(notifications);
    }

    /**
     * 알림 읽음 처리
     */
    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable Long notificationId,
            @AuthenticationPrincipal String userId) {

        notificationService.markAsRead(notificationId, Integer.parseInt(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * 모든 알림 읽음 처리
     */
    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(@AuthenticationPrincipal String userId) {
        notificationService.markAllAsRead(Integer.parseInt(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * 읽지 않은 알림 개수 조회
     */
    @GetMapping("/unread-count")
    public ResponseEntity<Integer> getUnreadCount(@AuthenticationPrincipal String userId) {
        Integer count = notificationService.getUnreadCount(Integer.parseInt(userId));
        return ResponseEntity.ok(count);
    }

    /**
     * 모든 알림 목록 조회 (읽음/안읽음 포함)
     */
    @GetMapping("/all")
    public ResponseEntity<PageResponse<NotificationResponse>> getAllNotifications(
            @AuthenticationPrincipal String userId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "5") int limit) {

        Pageable pageable = PageRequest.of(page - 1, limit);
        PageResponse<NotificationResponse> notifications = notificationService.getAllNotifications(
                Integer.parseInt(userId), pageable);

        return ResponseEntity.ok(notifications);
    }

    /**
     * 알림 삭제
     */
    @DeleteMapping("/{notificationId}")
    public ResponseEntity<Void> deleteNotification(
            @PathVariable Long notificationId,
            @AuthenticationPrincipal String userId) {

        notificationService.deleteNotification(notificationId, Integer.parseInt(userId));
        return ResponseEntity.noContent().build();
    }
}
