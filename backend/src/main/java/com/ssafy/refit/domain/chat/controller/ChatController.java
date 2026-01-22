package com.ssafy.refit.domain.chat.controller;

import com.ssafy.refit.domain.chat.dto.ChatHistoryResponse;
import com.ssafy.refit.domain.chat.dto.request.ChatMessageSendRequest;
import com.ssafy.refit.domain.chat.dto.request.ChatRoomCreateRequest;
import com.ssafy.refit.domain.chat.entity.ChatRoom;
import com.ssafy.refit.domain.chat.service.ChatMessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/chats")
@RequiredArgsConstructor
public class ChatController {
	
    private final ChatMessageService chatservice;
    
    /* 채팅방 생성 */
    @PostMapping
    public ResponseEntity<ChatRoomCreateResponse> createChatRoom(@RequestBody ChatRoomCreateRequest request
                                             , @AuthenticationPrincipal SessionUser loginUser) {
        ChatRoomCreateResponse response = chatService.createChatRoom(loginUser.getUserId(),
                        request.getOtherUserId()
                );

        return ResponseEntity.ok(response);
    }

    /* 채팅방 목록 */
    @GetMapping
    public List<ChatRoom> ChatRoomList(@RequestBody ChatRoomCreateRequest request) {
        return null;
    }

    /* 채팅 기록 조회 */
    @GetMapping("/{roomId}")
    public ChatHistoryResponse<Void> getChatHistory(@PathVariable int roomId
                                                  , @RequestBody ChatRoomCreateRequest request) {
        return null;
    }

    /* 메세지 전송 */
    @PostMapping("/{roomId}")
    public ResponseEntity<Void> sendMessage(@PathVariable int roomId
                                          , @RequestBody ChatMessageSendRequest request) {
        return null;
    }

    /* 채팅방 삭제 */
    @DeleteMapping("/{roomId}")
    public ResponseEntity<Void> deleteChatRoom(@PathVariable int roomId
                                             , @RequestBody ChatRoomCreateRequest request) {
        return null; //TODO. 아직 안함
    }
}