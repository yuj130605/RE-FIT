package com.ssafy.refit.domain.chat.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class ChatRoomSummaryRow {

    private Integer roomId;

    // otherUser 용
    private Integer otherUserId;
    private String otherUserNickname;

    // lastMessage 용
    private Long lastMessageId;
    private String lastMessage;
    private LocalDateTime lastMessageAt;

    private Long unreadCount;
}
