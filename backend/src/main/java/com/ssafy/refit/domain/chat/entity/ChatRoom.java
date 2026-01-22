package com.ssafy.refit.domain.chat.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

import com.ssafy.refit.domain.user.entity.User;

/**
 * 채팅방 엔티티
 * 1:1 채팅방
 */
@Entity
@Table(name = "chat_rooms"
            , uniqueConstraints = {
              @UniqueConstraint(
                         name        = "uk_users"
                       , columnNames = {"user1_id", "user2_id"})
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder
@EqualsAndHashCode(of = "roomId")
public class ChatRoom {

    @Id // PK
    @GeneratedValue(strategy = GenerationType.IDENTITY) // auto_increment
    @Column(name = "room_id")
    private int roomId;

    @ManyToOne(fetch = FetchType.LAZY) // N:1 관계, 지연 로딩
    @JoinColumn(name = "user1_id", nullable = false)
    private User user1;

    @ManyToOne(fetch = FetchType.LAZY) // N:1 관계, 지연 로딩
    @JoinColumn(name = "user2_id", nullable = false)
    private User user2;

    @Column(name = "created_at", updatable = false, insertable = false)
    private LocalDateTime createdAt;

}