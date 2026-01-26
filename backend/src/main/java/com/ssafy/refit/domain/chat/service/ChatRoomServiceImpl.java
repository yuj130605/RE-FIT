package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.ChatLastMessageDto;
import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryRow;
import com.ssafy.refit.domain.chat.dto.ChatUserDto;
import com.ssafy.refit.domain.chat.dto.response.ChatMessageResponse;
import com.ssafy.refit.domain.chat.entity.ChatRoom;
import com.ssafy.refit.domain.chat.dto.request.ChatRoomCreateRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomCreateResponse;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomResponse;
import com.ssafy.refit.domain.chat.repository.ChatRoomRepository;
import com.ssafy.refit.domain.user.dto.SessionUser;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

@Service
@Transactional
@RequiredArgsConstructor
public class ChatRoomServiceImpl implements ChatRoomService {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageService chatMessageService;
    private final UserRepository userRepository;

    @Override
    public ChatRoomCreateResponse createChatRoom(SessionUser loginUser, ChatRoomCreateRequest request) {

        Integer loginId = loginUser.getUserId();
        Integer otherId = request.getOtherUserId();

        if (Objects.equals(loginId, otherId)) {
            throw new IllegalArgumentException("자기 자신과 채팅 불가");
        }

        // 항상 동일한 순서로 정렬 (중복 방지)
        int user1Id = Math.min(loginId, otherId);
        int user2Id = Math.max(loginId, otherId);

        // user1의 userId와 user2의 userId로 이미 생성된 방이 있는지 조회
        Integer roomId = chatRoomRepository
                .findByUser1_UserIdAndUser2_UserId(user1Id, user2Id)
                .map(ChatRoom::getRoomId)
                .orElseGet(() -> { // 없으면 새로 만들기
                    ChatRoom room = ChatRoom.builder()
                            .user1(userRepository.getReferenceById(user1Id))
                            .user2(userRepository.getReferenceById(user2Id))
                            .build();
                    return chatRoomRepository.save(room).getRoomId();
                });
        return new ChatRoomCreateResponse(roomId);
    }

    @Override
    public List<ChatRoomSummaryDto> getChatRooms(SessionUser loginUser) {

        int loginUserId = loginUser.getUserId();

        List<ChatRoomSummaryRow> rows =
                chatRoomRepository.findChatRoomSummaryRows(loginUserId);

        // 결과 없으면 바로 반환
        if (rows.isEmpty()) {
            return List.of();
        }

        return rows.stream()
                .map(row -> new ChatRoomSummaryDto(
                        row.getRoomId(),

                        new ChatUserDto(
                                row.getOtherUserId(),
                                row.getOtherUserNickname()
                        ),

                        row.getLastMessageId() == null
                                ? null
                                : new ChatLastMessageDto(
                                row.getLastMessageId(),
                                row.getLastMessage(),
                                row.getLastMessageAt()
                        ),

                        row.getUnreadCount()
                ))
                .toList();
    }

    @Override
    public ChatRoomResponse enterChatRoom(SessionUser loginUser, Integer roomId) {
        Integer loginUserId = loginUser.getUserId();

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        boolean isUser1 = Objects.equals(room.getUser1().getUserId(), loginUserId);
        boolean isUser2 = Objects.equals(room.getUser2().getUserId(), loginUserId);

        if (!isUser1 && !isUser2)
            throw new SecurityException("채팅방 접근 권한 없음");

        if (room.isLeftBy(loginUserId)) {
            room.rejoin(loginUserId);
        }

        User otherUser = isUser1 ? room.getUser2() : room.getUser1();

        // 메시지 읽음 처리
        chatMessageService.markAsRead(loginUser, roomId);

        // 메시지 조회
        List<ChatMessageResponse> messages =
                chatMessageService.getMessages(
                        loginUser
                        , roomId
                        , null // 최초 입장은 beforeMessageId 없음
                        , 50         // 기본 limit 우선 마음대로 넣음
                );
        return new ChatRoomResponse(
                room.getRoomId(),
                new ChatUserDto(
                        otherUser.getUserId()
                        , otherUser.getNickname()
                ),
                messages
        );
    }

    @Override
    public void leaveChatRoom(SessionUser loginUser, Integer roomId) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        Integer loginUserId = loginUser.getUserId();

        if (!Objects.equals(room.getUser1().getUserId(), loginUserId)
                && !Objects.equals(room.getUser2().getUserId(), loginUserId))
            throw new IllegalArgumentException("채팅방 접근 권한 없음");

        room.leave(loginUserId);
        chatRoomRepository.save(room);
    }
}
