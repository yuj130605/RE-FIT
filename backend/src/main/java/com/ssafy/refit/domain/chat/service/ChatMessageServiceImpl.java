package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.response.ChatMessageResponse;
import com.ssafy.refit.domain.chat.entity.ChatMessage;
import com.ssafy.refit.domain.chat.entity.ChatRoom;
import com.ssafy.refit.domain.chat.repository.ChatMessageRepository;
import com.ssafy.refit.domain.chat.repository.ChatRoomRepository;
import com.ssafy.refit.domain.user.dto.SessionUser;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

@Service
@Transactional
@RequiredArgsConstructor
public class ChatMessageServiceImpl implements ChatMessageService {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;

    /**
     * 메시지 전송 (WebSocket / HTTP 공용)
     */
    @Override
    public ChatMessageResponse sendMessage(SessionUser loginUser
                                         , Integer roomId
                                         , String message
    ) {
        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        if (!room.isMember(loginUser.getUserId())) {
            throw new SecurityException("채팅방 접근 권한 없음");
        }

        User sender = userRepository.getReferenceById(loginUser.getUserId());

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
    @Override
    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getMessages(SessionUser loginUser
                                               , Integer roomId
                                               , Long beforeMessageId
                                               , int limit
    ) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        if (!room.isMember(loginUser.getUserId())) {
            throw new SecurityException("채팅방 접근 권한 없음");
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
    @Override
    public void markAsRead(SessionUser loginUser, Integer roomId) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        if (!room.isMember(loginUser.getUserId())) {
            throw new SecurityException("채팅방 접근 권한 없음");
        }

        chatMessageRepository.markAsRead(roomId, loginUser.getUserId());
    }
}
