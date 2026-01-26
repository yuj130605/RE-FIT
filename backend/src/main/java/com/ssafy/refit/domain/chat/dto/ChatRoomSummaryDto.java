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

    private Integer roomId;                 // 채팅방 ID
    private ChatUserDto otherUser;          // 상대 유저
    private String lastMessage;             // 마지막 메시지 내용
    private LocalDateTime lastMessageAt;    // 마지막 메시지 시간
    private long unreadCount;               // 안 읽은 메시지 수
}
