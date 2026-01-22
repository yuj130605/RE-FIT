package com.ssafy.refit.domain.chat.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

import com.ssafy.refit.domain.chat.entity.ChatMessage;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageHistoryDto {

    private Long messageId;
    private String message;
    private boolean isRead;
    private LocalDateTime sentAt;
    private ChatUserDto sender;
    
}