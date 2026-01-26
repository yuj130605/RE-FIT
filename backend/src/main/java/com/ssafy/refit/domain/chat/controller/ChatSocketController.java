package com.ssafy.refit.domain.chat.controller;

import com.ssafy.refit.domain.chat.dto.request.ChatMessageSendRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatMessageResponse;
import com.ssafy.refit.domain.chat.service.ChatMessageService;
import com.ssafy.refit.domain.chat.service.ChatMessageServicesss;
import com.ssafy.refit.domain.user.dto.SessionUser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
@Slf4j
public class ChatSocketController {

    private static final String TOPIC_PREFIX = "/topic/chat/room/";

    private final ChatMessageService chatMessageService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * STOMP으로 들어오는 채팅 메시지 처리
     * 클라이언트는 `/app/chat/{roomId}`로 전송
     */
    @MessageMapping("/chat/{roomId}")
    public void handleChatMessage(@DestinationVariable Integer roomId
                                , ChatMessageSendRequest request
                                , SimpMessageHeaderAccessor headerAccessor
    ) {

        if (headerAccessor.getSessionAttributes() == null) {
            log.warn("WebSocket sessionAttributes is null");
            return;
        }

        Integer userId = (Integer) headerAccessor.getSessionAttributes().get("userId");
        String nickname = (String) headerAccessor.getSessionAttributes().get("nickname");

        if (userId == null) {
            log.warn("WebSocket message from anonymous user - ignoring");
            return;
        }

        SessionUser sessionUser = new SessionUser(userId, nickname);

        ChatMessageResponse response = chatMessageService.sendMessage(
                sessionUser,
                roomId,
                request.getMessage()
        );

        // 해당 룸 구독자에게 실시간 전송
        messagingTemplate.convertAndSend(TOPIC_PREFIX + roomId, response);
    }
}