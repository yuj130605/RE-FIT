package com.ssafy.refit.domain.chat.controller;

import com.ssafy.refit.domain.chat.dto.request.ChatMessageSendRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatMessageResponse;
import com.ssafy.refit.domain.chat.service.ChatMessageServicesss;
import com.ssafy.refit.domain.user.dto.SessionUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/chats")
public class ChatMessageController {

    private static final String TOPIC_PREFIX = "/topic/chat/room/";

    private final ChatMessageServicesss chatMessageService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * 채팅 메시지 전송 (HTTP)
     *
     * 1. 권한 체크
     * 2. DB 저장
     * 3. WebSocket 실시간 push
     */
    @PostMapping("/{roomId}/messages")
    public ChatMessageResponse sendMessage(
            @PathVariable Integer roomId,
            @RequestBody @Valid ChatMessageSendRequest request,
            @SessionAttribute SessionUser loginUser
    ) {
        // 메시지 DB 저장
        ChatMessageResponse response =
                chatMessageService.sendMessage(
                        loginUser,
                        roomId,
                        request.getMessage()
                );

        // WebSocket 구독자에게 실시간 전송
        messagingTemplate.convertAndSend(
                TOPIC_PREFIX + roomId,
                response
        );

        return response;
    }
}
