package com.ssafy.refit.domain.chat.dto;

import com.ssafy.refit.domain.chat.dto.ChatUserDto;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatRoomSummaryDto {

    // 채팅 목록 보여주기용

    private Integer roomId;
    private ChatUserDto otherUser;
    private ChatLastMessageDto lastMessage;
    private long unreadCount;
}
