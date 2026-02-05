package com.ssafy.refit.domain.notification.service;

import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.notification.dto.NotificationResponse;
import com.ssafy.refit.domain.notification.entity.Notification;
import com.ssafy.refit.domain.notification.entity.NotificationType;
import com.ssafy.refit.domain.notification.repository.NotificationRepository;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 알림 서비스
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * 알림 생성 및 WebSocket으로 전송
     */
    /**
     * 알림 생성 및 WebSocket으로 전송 (Integer relatedId 호환용)
     */
    @Transactional
    public void createNotification(Integer userId, NotificationType type, String title, String message,
            Integer relatedId) {
        createNotification(userId, type, title, message, relatedId != null ? relatedId.longValue() : null);
    }

    /**
     * 알림 생성 및 WebSocket으로 전송
     */
    @Transactional
    public void createNotification(Integer userId, NotificationType type, String title, String message,
            Long relatedId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        Notification notification = Notification.builder()
                .recipient(user)
                .type(type)
                .title(title)
                .message(message)
                .relatedId(relatedId)
                .isRead(false)
                .build();

        Notification saved = notificationRepository.save(notification);

        // WebSocket으로 실시간 전송
        NotificationResponse response = NotificationResponse.from(saved);
        messagingTemplate.convertAndSend("/topic/notifications/" + userId, response);

        log.info("알림 생성 및 전송 완료 - userId: {}, type: {}", userId, type);
    }

    /**
     * 사용자의 읽지 않은 알림 목록 조회
     */
    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getNotifications(Integer userId, Pageable pageable) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        Page<NotificationResponse> notifications = notificationRepository
                .findAllByRecipientAndIsReadFalseOrderByCreatedAtDesc(user, pageable)
                .map(NotificationResponse::from);

        return PageResponse.of(notifications);
    }

    /**
     * 알림 읽음 처리
     */
    @Transactional
    public void markAsRead(Long notificationId, Integer userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("알림을 찾을 수 없습니다."));

        if (!notification.getRecipient().getUserId().equals(userId)) {
            throw new ForbiddenException("해당 알림에 접근할 권한이 없습니다.");
        }

        notification.markAsRead();
        notificationRepository.save(notification);
    }

    /**
     * 모든 알림 읽음 처리
     */
    @Transactional
    public void markAllAsRead(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        notificationRepository.markAllAsReadByRecipient(user);
    }

    /**
     * 읽지 않은 알림 개수 조회
     */
    @Transactional(readOnly = true)
    public Integer getUnreadCount(Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        return notificationRepository.countUnreadByRecipient(user);
    }

    /**
     * 사용자의 모든 알림 목록 조회 (읽음/안읽음 포함)
     */
    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getAllNotifications(Integer userId, Pageable pageable) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        Page<NotificationResponse> notifications = notificationRepository
                .findAllByRecipientOrderByCreatedAtDesc(user, pageable)
                .map(NotificationResponse::from);

        return PageResponse.of(notifications);
    }

    /**
     * 알림 삭제
     */
    @Transactional
    public void deleteNotification(Long notificationId, Integer userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("알림을 찾을 수 없습니다."));

        if (!notification.getRecipient().getUserId().equals(userId)) {
            throw new ForbiddenException("해당 알림에 접근할 권한이 없습니다.");
        }

        notificationRepository.delete(notification);
    }
}
