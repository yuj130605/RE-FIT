package com.ssafy.refit.domain.chat.controller;

import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.dto.request.ChatMessageSendRequest;
import com.ssafy.refit.domain.chat.dto.request.ChatRoomCreateRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatMessageResponse;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomCreateResponse;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomResponse;
import com.ssafy.refit.domain.chat.service.ChatMessageService;
import com.ssafy.refit.domain.chat.service.ChatRoomService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 채팅 관련 REST API 컨트롤러
 * - 채팅방 생성
 * - 채팅방 목록 조회
 * - 채팅방 입장(채팅 기록 조회)
 * - 채팅방 나가기(삭제)
 * - 메시지 전송
 */
@RestController
@RequestMapping("/api/chats")
@RequiredArgsConstructor
public class ChatController {

    private final ChatRoomService chatRoomService;
    private final ChatMessageService chatMessageService;


    /**
     * 채팅방 생성
     * POST /api/chats
     */
    @PostMapping
    public ResponseEntity<ChatRoomCreateResponse> createChatRoom(@AuthenticationPrincipal String userId
                                                               , @RequestBody ChatRoomCreateRequest request
    ) {
        Integer uid = Integer.valueOf(userId);
        return ResponseEntity.ok(
                chatRoomService.createChatRoom(uid, request)
        );
    }

    /**
     * 채팅방 목록 조회
     * GET /api/chats
     */
    @GetMapping
    public ResponseEntity<List<ChatRoomSummaryDto>> getChatRooms(@AuthenticationPrincipal String userId
    ) {
        Integer uid = Integer.valueOf(userId);
        return ResponseEntity.ok(
                chatRoomService.getChatRooms(uid)
        );
    }

    /**
     * 채팅방 입장 (채팅 기록 조회)
     * GET /api/chats/{roomId}
     */
    @GetMapping("/{roomId}")
    public ResponseEntity<ChatRoomResponse> enterChatRoom(@PathVariable Integer roomId
                                                        , @AuthenticationPrincipal String userId
    ) {
        Integer uid = Integer.valueOf(userId);
        return ResponseEntity.ok(
                chatRoomService.enterChatRoom(uid, roomId)
        );
    }

    /**
     * 채팅 기록 조회 (무한 스크롤)
     * GET /api/chats/{roomId}/messages?lastId={messageId}&limit={limit}
     */
    @GetMapping("/{roomId}/messages")
    public ResponseEntity<List<ChatMessageResponse>> getChatMessages(
            @PathVariable Integer roomId,
            @RequestParam(required = false) Long lastId, // 마지막으로 조회된 메시지 ID (Cursor)
            @RequestParam(defaultValue = "50") int limit,
            @AuthenticationPrincipal String userId) {

        Integer uid = Integer.valueOf(userId);
        return ResponseEntity.ok(
                chatMessageService.getMessages(uid, roomId, lastId, limit)
        );
    }

    /**
     * 채팅방 나가기 (삭제)
     * DELETE /api/chats/{roomId}
     */
    @DeleteMapping("/{roomId}")
    public ResponseEntity<Void> deleteChatRoom(@PathVariable Integer roomId
                                             , @AuthenticationPrincipal String userId
    ) {

        Integer uid = Integer.valueOf(userId);
        chatRoomService.leaveChatRoom(uid, roomId);
        return ResponseEntity.noContent().build();
    }

//    /**
//     * 메시지 전송
//     * POST /api/chats/{roomId}
//     */
//    @PostMapping("/{roomId}")
//    public ResponseEntity<Void> sendMessage(@PathVariable Integer roomId
//                                          , @AuthenticationPrincipal String userId
//                                          , @RequestBody ChatMessageSendRequest request
//    ) {
//        Integer uid = Integer.valueOf(userId);
//        chatMessageService.sendMessage(uid, roomId, request.getMessage());
//        return ResponseEntity.ok().build();
//    }
}
