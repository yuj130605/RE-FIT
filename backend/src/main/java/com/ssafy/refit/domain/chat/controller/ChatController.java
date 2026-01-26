package com.ssafy.refit.domain.chat.controller;

import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.dto.request.ChatMessageSendRequest;
import com.ssafy.refit.domain.chat.dto.request.ChatRoomCreateRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomCreateResponse;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomResponse;
import com.ssafy.refit.domain.chat.service.ChatMessageService;
import com.ssafy.refit.domain.chat.service.ChatRoomService;
import com.ssafy.refit.domain.user.dto.SessionUser;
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
    public ResponseEntity<ChatRoomCreateResponse> createChatRoom(//@AuthenticationPrincipal SessionUser loginUser
                                                                 @RequestBody ChatRoomCreateRequest request
    ) {

        SessionUser loginUser = new SessionUser(1, "테스트유저"); // 임시

        return ResponseEntity.ok(
                chatRoomService.createChatRoom(loginUser, request)
        );
    }

    /**
     * 채팅방 목록 조회
     * GET /api/chats
     */
    @GetMapping
    public ResponseEntity<List<ChatRoomSummaryDto>> getChatRooms(//@AuthenticationPrincipal SessionUser loginUser
    ) {

        SessionUser loginUser = new SessionUser(1, "테스트유저"); // 임시

        return ResponseEntity.ok(
                chatRoomService.getChatRooms(loginUser)
        );
    }

    /**
     * 채팅방 입장 (채팅 기록 조회)
     * GET /api/chats/{roomId}
     */
    @GetMapping("/{roomId}")
    public ResponseEntity<ChatRoomResponse> enterChatRoom(//@AuthenticationPrincipal SessionUser loginUser
                                                          @PathVariable Integer roomId
    ) {

        SessionUser loginUser = new SessionUser(1, "테스트유저"); // 임시

        return ResponseEntity.ok(
                chatRoomService.enterChatRoom(loginUser, roomId)
        );
    }

    /**
     * 채팅방 나가기 (삭제)
     * DELETE /api/chats/{roomId}
     */
    @DeleteMapping("/{roomId}")
    public ResponseEntity<Void> deleteChatRoom(//@AuthenticationPrincipal SessionUser loginUser
                                               @PathVariable Integer roomId
    ) {

        SessionUser loginUser = new SessionUser(1, "테스트유저"); // 임시

        chatRoomService.leaveChatRoom(loginUser, roomId);
        return ResponseEntity.noContent().build();
    }

    /**
     * 메시지 전송
     * POST /api/chats/{roomId}
     */
    @PostMapping("/{roomId}")
    public ResponseEntity<Void> sendMessage(@PathVariable Integer roomId
//                                          , @AuthenticationPrincipal SessionUser loginUser
            , @RequestBody ChatMessageSendRequest request
    ) {

        SessionUser loginUser = new SessionUser(1, "테스트유저"); // 임시

        chatMessageService.sendMessage(loginUser, roomId, request.getMessage());
        return ResponseEntity.ok().build();
    }
}
