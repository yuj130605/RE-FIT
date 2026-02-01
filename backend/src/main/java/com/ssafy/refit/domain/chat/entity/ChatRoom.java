package com.ssafy.refit.domain.chat.entity;

import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * 채팅방 엔티티
 * 1:1 채팅방
 */
@Entity
@Table(name = "chat_rooms")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder
@EqualsAndHashCode(of = "roomId")
public class ChatRoom {

    @Id // PK
    @GeneratedValue(strategy = GenerationType.IDENTITY) // auto_increment
    @Column(name = "room_id")
    private Integer roomId;

    @ManyToOne(fetch = FetchType.LAZY) // N:1 관계, 지연 로딩
    @JoinColumn(name = "user1_id", nullable = false)
    private User user1;

    @ManyToOne(fetch = FetchType.LAZY) // N:1 관계, 지연 로딩
    @JoinColumn(name = "user2_id", nullable = false)
    private User user2;

    @Column(name = "leave_status", columnDefinition = "TINYINT", nullable = false)
    @Builder.Default
    private Short leaveStatus = 0;

    @Column(name = "created_at", updatable = false, insertable = false)
    private LocalDateTime createdAt;

    /**
     * 채팅방 나가기
     */
    public void leave(int loginUserId) {
        // 이미 둘 다 나간 상태
        if (leaveStatus == 3) {
            throw new IllegalStateException("이미 종료된 채팅방입니다.");
        }

        // user1이 이미 나갔는데 또 나가기
        if (leaveStatus == 1 && loginUserId == user1.getUserId()) {
            throw new IllegalStateException("이미 나간 사용자입니다.");
        }

        // user2가 이미 나갔는데 또 나가기
        if (leaveStatus == 2 && loginUserId == user2.getUserId()) {
            throw new IllegalStateException("이미 나간 사용자입니다.");
        }

        // 아무도 안 나간 상태
        if (leaveStatus == 0) {
            if (loginUserId == user1.getUserId()) {
                this.leaveStatus = 1;
                return;
            }
            if (loginUserId == user2.getUserId()) {
                this.leaveStatus = 2;
                return;
            }
            throw new SecurityException("채팅방 참여자가 아닙니다.");
        }

        // 한 명 나간 상태 > 두 번째 나감
        this.leaveStatus = 3;
    }

    /**
     * 채팅방 멤버 여부 확인
     */
    public boolean isMember(Integer userId) {
        return user1.getUserId().equals(userId) || user2.getUserId().equals(userId);
    }

    public boolean isLeftBy(Integer userId) {
        if (leaveStatus == 0) return false;

        if (user1.getUserId().equals(userId)) {
            return leaveStatus == 1 || leaveStatus == 3;
        }
        if (user2.getUserId().equals(userId)) {
            return leaveStatus == 2 || leaveStatus == 3;
        }
        return false;
    }

    public void rejoin(Integer userId) {
        if (leaveStatus == 0) return;

        // User1이 재입장
        if (user1.getUserId().equals(userId)) {
            if (leaveStatus == 1) leaveStatus = 0;
            if (leaveStatus == 3) leaveStatus = 2; // User2만 나간 상태로 변경
        }
        // User2가 재입장
        else if (user2.getUserId().equals(userId)) {
            if (leaveStatus == 2) leaveStatus = 0;
            if (leaveStatus == 3) leaveStatus = 1; // User1만 나간 상태로 변경
        }
    }
}