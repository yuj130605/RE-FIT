package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.dto.ChatUserDto;
import com.ssafy.refit.domain.chat.dto.response.ChatResponse;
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

@Service
@Transactional
@RequiredArgsConstructor
public class ChatRoomServiceImpl implements ChatRoomService {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageService chatMessageService;
    private final UserRepository userRepository;

    @Override
    public ChatRoomCreateResponse createChatRoom(SessionUser loginUser, ChatRoomCreateRequest request) {

        int loginId = loginUser.getUserId();
        int otherId = request.getOtherUserId();

        if (loginId == otherId) {
            throw new IllegalArgumentException("자기 자신과 채팅 불가");
        }

        // 항상 동일한 순서로 정렬 (중복 방지)
        int user1Id = Math.min(loginId, otherId);
        int user2Id = Math.max(loginId, otherId);

        // user1의 userId와 user2의 userId로 이미 생성된 방이 있는지 조회
        int roomId = chatRoomRepository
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

        return chatRoomRepository.findByUser1_UserIdOrUser2_UserId(loginUserId, loginUserId)
            .stream().map(room -> { // 조회된 ChatRoom 엔티티 리스트를 하나씩 ChatRoomSummaryDto 로 변환
                User other =
                        room.getUser1().getUserId() == loginUserId
                                ? room.getUser2()
                                : room.getUser1();

                // 채팅방 목록 화면에 필요한 요약 정보 DTO 생성
                return new ChatRoomSummaryDto(
                        room.getRoomId()
                      , new ChatUserDto(other.getUserId(), other.getNickname())
                      , null // TODO. 채팅 구현 예
                      , null // TODO. 채팅 구현 예정
                      , 0L // TODO. 채팅 구현 예정
                );
            })
            .toList();
    }

    @Override
    public ChatRoomResponse enterChatRoom(SessionUser loginUser, int roomId) {
        int loginUserId = loginUser.getUserId();

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        boolean isUser1 = room.getUser1().getUserId() == loginUserId;
        boolean isUser2 = room.getUser2().getUserId() == loginUserId;

        if (!isUser1 && !isUser2)
            throw new SecurityException("채팅방 접근 권한 없음");

        User otherUser = isUser1 ? room.getUser2() : room.getUser1();

        // 메시지 읽음 처리
        chatMessageService.markAsRead(loginUser, roomId);

        // 메시지 조회
        List<ChatResponse> messages =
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
    public void leaveChatRoom(SessionUser loginUser, int roomId) {
        // TODO. 유저 테이블에 나간 유저 컬럼이 추가 되어야 함. 지금은 한명이 나가면 다른 한쪽도 나가짐.
        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        int loginUserId = loginUser.getUserId();

        if (room.getUser1().getUserId() != loginUserId && room.getUser2().getUserId() != loginUserId)
            throw new SecurityException("채팅방 접근 권한 없음");

        chatRoomRepository.delete(room);
    }
}
