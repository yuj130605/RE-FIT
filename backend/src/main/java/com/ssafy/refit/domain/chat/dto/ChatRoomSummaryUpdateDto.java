package com.ssafy.refit.domain.chat.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class ChatRoomSummaryUpdateDto {
    private Integer roomId;
    private ChatUserDto otherUser;
    private String lastMessage;
    private Long unreadCount;
    private LocalDateTime sentAt;
}