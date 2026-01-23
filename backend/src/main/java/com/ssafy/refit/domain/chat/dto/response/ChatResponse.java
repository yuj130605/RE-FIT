package com.ssafy.refit.domain.chat.dto.response;

import com.ssafy.refit.domain.chat.entity.ChatMessage;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponse {

    // 채팅 메시지 한개 가져오기

    private Long messageId;
    private int senderId;
    private String senderNickname;
    private String content;
    private LocalDateTime sentAt;

    public static ChatResponse from(ChatMessage chatMessage) {
        return new ChatResponse(
                chatMessage.getMessageId(),                 // messageId
                chatMessage.getSender().getUserId(),        // senderId
                chatMessage.getSender().getNickname(),      // senderNickname
                chatMessage.getMessage(),                   // content
                chatMessage.getSentAt()                     // sentAt
        );
    }
}
