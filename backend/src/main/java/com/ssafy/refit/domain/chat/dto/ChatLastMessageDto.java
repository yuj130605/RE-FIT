package com.ssafy.refit.domain.chat.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatLastMessageDto {

    private Long messageId;
    private String message;
    private LocalDateTime sentAt;
}
