package com.ssafy.refit.domain.chat.dto.response;

import com.ssafy.refit.domain.chat.entity.ChatMessage;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageResponse {

    // 채팅 메시지 한개 가져오기

    private Long messageId;
    private Integer roomId;
    private Integer senderId;
    private String senderNickname;
    private String content;
    private Boolean isRead;
    private LocalDateTime sentAt;

    public static ChatMessageResponse from(ChatMessage chatMessage) {
        return new ChatMessageResponse(
                chatMessage.getMessageId()
              , chatMessage.getRoom().getRoomId()
              , chatMessage.getSender().getUserId()
              , chatMessage.getSender().getNickname()
              , chatMessage.getMessage()
              , chatMessage.isRead()
              , chatMessage.getSentAt()
        );
    }
}
