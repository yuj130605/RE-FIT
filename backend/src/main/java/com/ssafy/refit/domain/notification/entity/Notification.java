package com.ssafy.refit.domain.notification.entity;

import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 알림 엔티티
 */
@Entity
@Table(name = "notifications")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "notification_id")
    private Long notificationId;

    /**
     * 알림을 받을 사용자
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", referencedColumnName = "user_id", nullable = false)
    private User recipient;

    /**
     * 알림 타입
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 50)
    private NotificationType type;

    /**
     * 알림 제목
     */
    @Column(name = "title", nullable = false, length = 100)
    private String title;

    /**
     * 알림 메시지
     */
    @Column(name = "message", nullable = false, length = 500)
    private String message;

    /**
     * 관련 ID (clothesId, jobId, tradeId 등)
     * 알림 클릭 시 이동할 페이지 결정에 사용
     */
    @Column(name = "related_id")
    private Integer relatedId;

    /**
     * 읽음 여부
     */
    @Column(name = "is_read", nullable = false)
    @Builder.Default
    private Boolean isRead = false;

    /**
     * 생성 시각
     */
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * 알림을 읽음 처리
     */
    public void markAsRead() {
        this.isRead = true;
    }
}
