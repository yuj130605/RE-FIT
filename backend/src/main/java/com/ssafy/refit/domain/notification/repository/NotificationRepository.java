package com.ssafy.refit.domain.notification.repository;

import com.ssafy.refit.domain.notification.entity.Notification;
import com.ssafy.refit.domain.user.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * 알림 레포지토리
 */
@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /**
     * 사용자의 알림 목록 조회 (최신순)
     */
    Page<Notification> findAllByRecipientOrderByCreatedAtDesc(User recipient, Pageable pageable);

    /**
     * 사용자의 읽지 않은 알림 목록 조회 (최신순)
     */
    Page<Notification> findAllByRecipientAndIsReadFalseOrderByCreatedAtDesc(User recipient, Pageable pageable);

    /**
     * 사용자의 읽지 않은 알림 개수
     */
    @Query("SELECT COUNT(n) FROM Notification n WHERE n.recipient = :recipient AND n.isRead = false")
    Integer countUnreadByRecipient(@Param("recipient") User recipient);

    /**
     * 사용자의 모든 알림 읽음 처리
     */
    @Modifying
    @Transactional
    @Query("UPDATE Notification n SET n.isRead = true WHERE n.recipient = :recipient AND n.isRead = false")
    void markAllAsReadByRecipient(@Param("recipient") User recipient);
}
