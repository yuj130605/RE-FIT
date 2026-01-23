package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.response.ChatResponse;
import com.ssafy.refit.domain.chat.entity.ChatMessage;
import com.ssafy.refit.domain.chat.entity.ChatRoom;
import com.ssafy.refit.domain.chat.repository.ChatMessageRepository;
import com.ssafy.refit.domain.chat.repository.ChatRoomRepository;
import com.ssafy.refit.domain.user.dto.SessionUser;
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
public class ChatMessageServiceImpl implements ChatMessageService {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;

    @Override
    public void sendMessage(SessionUser loginUser, int roomId, String content) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        int senderId = loginUser.getUserId();

        if (room.getUser1().getUserId() != senderId && room.getUser2().getUserId() != senderId)
            throw new SecurityException("채팅방 접근 권한 없음");

        ChatMessage message = ChatMessage.builder()
                .room(room)
                .sender(userRepository.getReferenceById(senderId))
                .message(content)
                .isRead(false)
                .build();

        chatMessageRepository.save(message);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ChatResponse> getMessages(SessionUser loginUser, int roomId, Long beforeMessageId, int limit) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        int loginUserId = loginUser.getUserId();

        // 권한 체크
        if (room.getUser1().getUserId() != loginUserId && room.getUser2().getUserId() != loginUserId) {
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
                .map(ChatResponse::from)
                .toList();
    }

    @Override
    public void markAsRead(SessionUser loginUser, int roomId) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        int loginUserId = loginUser.getUserId();

        if (room.getUser1().getUserId() != loginUserId && room.getUser2().getUserId() != loginUserId)
            throw new SecurityException("채팅방 접근 권한 없음");

        chatMessageRepository.markAsRead(roomId, loginUserId);
    }
}
