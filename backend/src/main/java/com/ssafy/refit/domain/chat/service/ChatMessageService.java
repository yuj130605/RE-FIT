package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.ChatHistoryResponse;
import com.ssafy.refit.domain.chat.dto.ChatMessageHistoryDto;
import com.ssafy.refit.domain.chat.dto.request.ChatMessageSendRequest;
import com.ssafy.refit.domain.chat.dto.request.ChatRoomCreateRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomSummaryResponse;
import com.ssafy.refit.domain.chat.dto.ChatUserDto;
import com.ssafy.refit.domain.chat.entity.ChatMessage;
import com.ssafy.refit.domain.chat.entity.ChatRoom;
import com.ssafy.refit.domain.chat.repository.ChatMessageRepository;
import com.ssafy.refit.domain.chat.repository.ChatRoomRepository;
import com.ssafy.refit.domain.user.entity.User;

import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import org.springframework.security.access.AccessDeniedException;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ChatMessageService {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;

    /* 채팅방 목록 조회 */
    @Transactional(readOnly = true)
    public List<ChatRoomResponse> getChatRooms(int loginUserId) {
        return chatRoomRepository.findChatRoomsByUserId(loginUserId);
    }

    /* 채팅방 생성 */
    public int createChatroom(ChatRoomCreateRequest request, SessionUser loginUser) {

    		// 사용자 아이디 정렬
	    	int id1 = Math.min(loginUser.getUserId, request.getOtherUserId());
	    	int id2 = Math.max(loginUser.getUserId, request.getOtherUserId());
	
	    	User user1 = userRepository.getReferenceById(id1); // 연관관계 설정
	    	User user2 = userRepository.getReferenceById(id2); // 연관관계 설정
    	
    	    return chatRoomRepository
                    .findByUser1AndUser2(user1, user2) // 기존 채팅방 조회
    	            .map(ChatRoom::getRoomId) // 기존 채팅방이 있으면 roomId 반환
    	            .orElseGet(() -> { // 없으면 새 채팅방 생성
    	                ChatRoom room = ChatRoom.builder()
    	                        .user1(user1)
    	                        .user2(user2)
    	                        .build();
    	                return chatRoomRepository.save(room).getRoomId();
    	            });
    	}
    
    @Transactional
    public ChatHistoryResponse enterChastRoom(int roomId, int loginUserId) {

        // 채팅방 조회
        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("채팅방 없음"));

        // 권한 체크
        if (room.getUser1().getUserId() != loginUserId
         && room.getUser2().getUserId() != loginUserId) {
            throw new AccessDeniedException("채팅방 접근 권한 없음");
        }

        // 상대 유저 계산
        User otherUserEntity =
                room.getUser1().getUserId() == loginUserId
                    ? room.getUser2()
                    : room.getUser1();

        ChatUserDto otherUser =
                new ChatUserDto(
                    otherUserEntity.getUserId(),
                    otherUserEntity.getNickname()
                );

        // 읽음 처리
        chatMessageRepository.markMessagesAsRead(roomId, loginUserId);

        // 메시지 조회
        List<ChatMessage> messages = chatMessageRepository.findByRoom_RoomIdOrderBySentAtAsc(roomId);

        // 메시지 DTO 변환
        List<ChatMessageHistoryDto> histories = messages.stream()
                .map(ChatMessageHistoryDto::from)
                .toList();

        // 응답 DTO 조립
        return new ChatHistoryResponse(roomId, otherUser, histories);
    }
    
    /* 메시지 전송 */
    public ChatHistoryResponse sendMessage(ChatMessageSendRequest request, int loginUserId) {

        // 발신자 및 채팅방 조회
        User sender = userRepository.getReferenceById(loginUserId);
        ChatRoom room = chatRoomRepository.getReferenceById(request.getRoomId());
    	
    		// 메시지 저장
        ChatMessage message = ChatMessage.builder()
                .room(room)
                .sender(sender)
                .message(request.getMessage())
                .isRead(false)
                .build();

        // 저장된 메시지 반환
        ChatMessage saved = chatMessageRepository.save(message);
        return ChatHistoryResponse.from(saved);
    }
    
    /* 알림 */
    @Transactional(readOnly = true)
    public int getUnreadCount(int roomId, int loginUserId) {
        return chatMessageRepository
                .countByRoom_RoomIdAndSender_UserIdNotAndIsReadFalse(roomId, loginUserId);
    }
}
