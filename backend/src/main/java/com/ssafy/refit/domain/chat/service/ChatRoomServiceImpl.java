package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.dto.request.ChatRoomCreateRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatResponse;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomCreateResponse;
import com.ssafy.refit.domain.chat.entity.ChatMessage;
import com.ssafy.refit.domain.chat.entity.ChatRoom;
import com.ssafy.refit.domain.chat.repository.ChatRoomRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class ChatRoomServiceImpl implements ChatRoomService {

    private final ChatRoomRepository chatRoomRepository;
    private final UserRepository userRepository;

    /** 채팅방 생성 */
    public ChatRoomCreateResponse createChatroom(SessionUser loginUser
                                               , ChatRoomCreateRequest request) {

        int loginId = loginUser.getUserId();
        int otherId = request.getOtherUserId();

        if (loginId == otherId)
            throw new IllegalArgumentException("자기 자신과 채팅 불가");

        int user1Id = Math.min(loginId, otherId);
        int user2Id = Math.max(loginId, otherId);

        int roomId = chatRoomRepository
                .findByUser1_UserIdAndUser2_UserId(user1Id, user2Id)
                .map(ChatRoom::getRoomId)
                .orElseGet(() -> {
                    ChatRoom room = ChatRoom.builder()
                            .user1(userRepository.getReferenceById(user1Id))
                            .user2(userRepository.getReferenceById(user2Id))
                            .build();
                    return chatRoomRepository.save(room).getRoomId();
                });

        return new ChatRoomCreateResponse(roomId);
    }

    /** 채팅방 단건 조회 */
    public ChatResponse enterChatRoom(SessionUser loginUser
                                    , int roomId) {

        ChatRoomRepository.find(roomId);

        // 메시지 조회
        List<ChatMessage> messages =
                chatMessageRepository.findRecentByRoomId(roomId, 50);

        // 읽음 처리
        chatMessageRepository.markAsRead(roomId, loginUserId);

        // 응답 DTO 조립
        return ChatResponse.of(room, loginUserId, messages);
    }

    /** 채팅방 목록 조회 */
    public List<ChatRoomSummaryDto> getChatRooms(SessionUser loginUser) {
        return chatRoomRepository.findChatRoom(loginUser.getUserId());
    }

    /** 채팅방 삭제 */

}
