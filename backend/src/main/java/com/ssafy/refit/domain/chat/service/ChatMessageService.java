package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.response.ChatMessageResponse;
import com.ssafy.refit.domain.chat.entity.ChatMessage;
import com.ssafy.refit.domain.chat.entity.ChatRoom;
import com.ssafy.refit.domain.chat.repository.ChatMessageRepository;
import com.ssafy.refit.domain.chat.repository.ChatRoomRepository;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class ChatMessageService {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;

    /**
     * 메시지 전송 (WebSocket / HTTP 공용)
     */
    public ChatMessageResponse sendMessage(Integer loginUserId
                                         , Integer roomId
                                         , String message
    ) {
        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다."));

        if (!room.isMember(loginUserId)) {
            throw new SecurityException("채팅방에 접근할 권한이 없습니다.");
        }

        // 상대방 찾기
        Integer otherUserId = room.getUser1().getUserId().equals(loginUserId)
                ? room.getUser2().getUserId()
                : room.getUser1().getUserId();

        // 상대방이 나간 상태면 자동 재입장
        if (room.isLeftBy(otherUserId)) {
            room.rejoin(otherUserId);
        }

        // 상대방 탈퇴 여부 확인
        if (!userRepository.existsById(otherUserId)) {
            throw new IllegalStateException("상대방이 탈퇴하여 메시지를 보낼 수 없습니다.");
        }

        User sender = userRepository.getReferenceById(loginUserId);

        ChatMessage chatmessage = ChatMessage.builder()
                .room(room)
                .sender(sender)
                .message(message)
                .isRead(false)
                .build();

        ChatMessage saved = chatMessageRepository.save(chatmessage);

        return ChatMessageResponse.from(saved);
    }


    /**
     * 채팅 메시지 조회 (스크롤/무한 페이징)
     */
    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessages(Integer loginUserId
                                               , Integer roomId
                                               , Long beforeMessageId
                                               , int limit
    ) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다."));

        if (!room.isMember(loginUserId)) {
            throw new SecurityException("채팅방에 접근할 권한이 없습니다.");
        }

        Pageable pageable = PageRequest.of(0, limit);

        List<ChatMessage> messages = beforeMessageId == null
                ? chatMessageRepository
                    .findByRoom_RoomIdOrderByMessageIdDesc(roomId, pageable)
                : chatMessageRepository
                    .findByRoom_RoomIdAndMessageIdLessThanOrderByMessageIdDesc(roomId, beforeMessageId, pageable);

        return messages.stream()
                .sorted(Comparator.comparing(ChatMessage::getMessageId))
                .map(ChatMessageResponse::from)
                .toList();
    }

    /**
     * 채팅방 메시지 읽음 처리
     */
    public void markAsRead(Integer loginUserId, Integer roomId) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다."));

        if (!room.isMember(loginUserId)) {
            throw new SecurityException("채팅방에 접근할 권한이 없습니다.");
        }

        chatMessageRepository.markAsRead(roomId, loginUserId);
    }
}
