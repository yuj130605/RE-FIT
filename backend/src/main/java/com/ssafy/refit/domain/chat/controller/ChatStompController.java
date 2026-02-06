package com.ssafy.refit.domain.chat.controller;

import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryUpdateDto;
import com.ssafy.refit.domain.chat.dto.request.ChatMessageSendRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatMessageResponse;
import com.ssafy.refit.domain.chat.dto.response.ChatReadEventResponse;
import com.ssafy.refit.domain.chat.service.ChatMessageService;
import com.ssafy.refit.domain.chat.service.ChatRoomService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
@Slf4j
@Controller
@RequiredArgsConstructor
public class ChatStompController {

    private static final String TOPIC_PREFIX = "/topic/chat/room/";

    private final ChatMessageService chatMessageService;
    private final ChatRoomService chatRoomService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * STOMP 메시지 전송
     */
    @MessageMapping("/chats/send")
    public void sendMessage(Principal principal
                          , @Payload ChatMessageSendRequest request
    ) {
        Integer senderId = Integer.valueOf(principal.getName());
        Integer roomId = request.getRoomId();

        log.info("[STOMP] sendMessage 호출");
        log.info("principal = {}", principal.getName());
        log.info("roomId = {}", request.getRoomId());
        log.info("message = {}", request.getMessage());

        try {
            // 1. DB 저장
            ChatMessageResponse response =
                    chatMessageService.sendMessage(senderId, roomId, request.getMessage());

            // 2. 구독자에게 push
            messagingTemplate.convertAndSend(
                    TOPIC_PREFIX + roomId,
                    response
            );

            Integer targetUserId =
                    chatRoomService.getOtherUserId(roomId, senderId);

            ChatRoomSummaryUpdateDto summary =
                    chatRoomService.buildSummaryUpdate(
                            roomId,
                            targetUserId,
                            request.getMessage()
                    );

            messagingTemplate.convertAndSend(
                    "/topic/chat/rooms/" + targetUserId,
                    summary
            );
        } catch (Exception e) {
            // 에러 발생 시 해당 방 구독자(보낸 사람)에게 에러 메시지 전송
            // 예: "채팅방을 찾을 수 없습니다" (방 삭제됨), "상대방이 탈퇴..." (유저 삭제됨) 등
            messagingTemplate.convertAndSend(
                    TOPIC_PREFIX + roomId,
                    java.util.Map.of("type", "ERROR", "message", e.getMessage())
            );
        }
    }
    /**
     * STOMP 메시지 읽음 처리
     */
    @MessageMapping("/chats/read")
    public void markAsRead(Principal principal, @Payload ChatMessageSendRequest request) {
        Integer loginUserId = Integer.valueOf(principal.getName());
        Integer roomId = request.getRoomId();

        chatMessageService.markAsRead(loginUserId, roomId);

        // 안 읽은 메시지 수 갱신을 위해 요약 정보 push
        ChatRoomSummaryUpdateDto summary =
                chatRoomService.buildSummaryUpdate(
                        roomId,
                        loginUserId,
                        "" 
                );

        messagingTemplate.convertAndSend(
                "/topic/chat/rooms/" + loginUserId,
                summary
        );

        // 해당 채팅방 구독자들에게 읽음 이벤트 전송 (실시간 UI 반영용)
        messagingTemplate.convertAndSend(
                TOPIC_PREFIX + roomId,
                new ChatReadEventResponse(roomId, loginUserId)
        );
    }

}
