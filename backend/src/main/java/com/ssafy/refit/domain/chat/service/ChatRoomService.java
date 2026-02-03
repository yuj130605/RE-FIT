package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.ChatLastMessageDto;
import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryUpdateDto;
import com.ssafy.refit.domain.chat.dto.ChatUserDto;
import com.ssafy.refit.domain.chat.dto.response.ChatMessageResponse;
import com.ssafy.refit.domain.chat.dto.row.ChatRoomSummaryBaseRow;
import com.ssafy.refit.domain.chat.dto.row.ChatRoomUnreadCountRow;
import com.ssafy.refit.domain.chat.entity.ChatRoom;
import com.ssafy.refit.domain.chat.dto.request.ChatRoomCreateRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomCreateResponse;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomResponse;
import com.ssafy.refit.domain.chat.repository.ChatMessageRepository;
import com.ssafy.refit.domain.chat.repository.ChatRoomRepository;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@Transactional
@RequiredArgsConstructor
public class ChatRoomService {

        private final ChatRoomRepository chatRoomRepository;
        private final ChatMessageRepository chatMessageRepository;
        private final ChatMessageService chatMessageService;
        private final UserRepository userRepository;

        public ChatRoomCreateResponse createChatRoom(Integer loginUserId, ChatRoomCreateRequest request) {

                Integer otherId = request.getOtherUserId();

                if (Objects.equals(loginUserId, otherId)) {
                        throw new IllegalArgumentException("자기 자신과 채팅할 수 없습니다.");
                }

                // 항상 동일한 순서로 정렬 (중복 방지)
                int user1Id = Math.min(loginUserId, otherId);
                int user2Id = Math.max(loginUserId, otherId);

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

        @Transactional(readOnly = true)
        public List<ChatRoomSummaryDto> getChatRooms(Integer loginUserId) {

                // 채팅방 + 상대 유저 + 마지막 메시지
                List<ChatRoomSummaryBaseRow> baseRows = chatRoomRepository.findChatRoomBaseRows(loginUserId);

                if (baseRows.isEmpty()) {
                        return List.of();
                }

                // roomId 목록 추출
                List<Integer> roomIds = baseRows.stream()
                                .map(ChatRoomSummaryBaseRow::roomId)
                                .toList();

                // 채팅방 별 안 읽은 메시지 수
                Map<Integer, Long> unreadCountMap = chatMessageRepository
                                .countUnreadMessagesByRoomIds(loginUserId, roomIds)
                                .stream()
                                .collect(Collectors.toMap(
                                                ChatRoomUnreadCountRow::roomId,
                                                ChatRoomUnreadCountRow::unreadCount));

                // 최종 DTO 조립 (프론트 응답용)
                return baseRows.stream()
                                .map(row -> new ChatRoomSummaryDto(
                                                row.roomId(),

                                                // otherUser
                                                new ChatUserDto(
                                                                row.otherUserId(),
                                                                row.otherNickname()),

                                                // lastMessage (메시지 없는 방도 고려)
                                                row.lastMessageId() == null
                                                                ? null
                                                                : new ChatLastMessageDto(
                                                                                row.lastMessageId(),
                                                                                row.lastMessage(),
                                                                                row.lastSentAt()),

                                                // unreadCount
                                                unreadCountMap.getOrDefault(row.roomId(), 0L)))
                                .toList();
        }

        public ChatRoomResponse enterChatRoom(Integer loginUserId, Integer roomId) {

                ChatRoom room = chatRoomRepository.findById(roomId)
                                .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다."));

                boolean isUser1 = Objects.equals(room.getUser1().getUserId(), loginUserId);
                boolean isUser2 = Objects.equals(room.getUser2().getUserId(), loginUserId);

                if (!isUser1 && !isUser2)
                        throw new SecurityException("채팅방에 접근할 권한이 없습니다.");

                if (room.isLeftBy(loginUserId)) {
                        room.rejoin(loginUserId);
                }

                User otherUser = isUser1 ? room.getUser2() : room.getUser1();

                // 메시지 읽음 처리
                chatMessageService.markAsRead(loginUserId, roomId);

                // 메시지 조회
                List<ChatMessageResponse> messages = chatMessageService.getMessages(
                                loginUserId, roomId, null // 최초 입장은 beforeMessageId 없음
                                , 50 // 기본 limit 우선 마음대로 넣음
                );
                return new ChatRoomResponse(
                                room.getRoomId(),
                                new ChatUserDto(
                                                otherUser.getUserId(), otherUser.getNickname()),
                                messages);
        }

        public void leaveChatRoom(Integer loginUserId, Integer roomId) {

                ChatRoom room = chatRoomRepository.findById(roomId)
                                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

                if (!Objects.equals(room.getUser1().getUserId(), loginUserId)
                                && !Objects.equals(room.getUser2().getUserId(), loginUserId))
                        throw new IllegalArgumentException("채팅방에 접근할 권한이 없습니다.");

                room.leave(loginUserId);
                chatRoomRepository.save(room);
        }

        public Integer getOtherUserId(Integer roomId, Integer senderId) {
                ChatRoom room = chatRoomRepository.findById(roomId)
                                .orElseThrow();

                return room.getUser1().getUserId().equals(senderId)
                                ? room.getUser2().getUserId()
                                : room.getUser1().getUserId();
        }

        public ChatRoomSummaryUpdateDto buildSummaryUpdate(Integer roomId, Integer senderId, String message) {
                ChatRoom room = chatRoomRepository.findById(roomId)
                                .orElseThrow(() -> new IllegalArgumentException("채팅방을 찾을 수 없습니다."));

                User otherUser = room.getUser1().getUserId().equals(senderId)
                                ? room.getUser2()
                                : room.getUser1();

                long unreadCount = chatMessageRepository.countUnread(roomId, senderId);

                return new ChatRoomSummaryUpdateDto(
                                roomId,
                                new ChatUserDto(otherUser.getUserId(), otherUser.getNickname()),
                                message,
                                unreadCount,
                                LocalDateTime.now());
        }
}
