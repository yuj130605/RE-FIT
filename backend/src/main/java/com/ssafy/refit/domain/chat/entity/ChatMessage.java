package com.ssafy.refit.domain.chat.entity;

import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 채팅 메시지 엔티티
 * 채팅방의 개별 메시지
 */
@Entity
@Table(name = "chat_messages")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED) // protected → JPA만 사용 가능
@AllArgsConstructor(access = AccessLevel.PRIVATE) // 권한 확인
@Builder
@EqualsAndHashCode(of = "messageId")
public class ChatMessage {

    @Id // PK
    @GeneratedValue(strategy = GenerationType.IDENTITY) // auto_increment
    @Column(name = "message_id")
    private Long messageId;

    @ManyToOne(fetch = FetchType.LAZY) // N:1 관계, 지연 로딩
    @JoinColumn(name = "room_id", nullable = false)
    private ChatRoom room;

    @ManyToOne(fetch = FetchType.LAZY) // N:1 관계, 지연 로딩
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @Column(name = "message", columnDefinition = "text")
    private String message;

    @Column(name = "is_read", nullable = false)
    private boolean isRead;

    @CreationTimestamp
    @Column(name = "sent_at", nullable = false, updatable = false)
    private LocalDateTime sentAt;

    // 역할 : 채팅 읽음 처리
    public void markRead() {
        this.isRead = true;
    }

}