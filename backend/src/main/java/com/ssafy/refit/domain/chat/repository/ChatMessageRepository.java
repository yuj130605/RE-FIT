package com.ssafy.refit.domain.chat.repository;

import com.ssafy.refit.domain.chat.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    // 채팅방 입장 시 이전 채팅 불러오기
    List<ChatMessage> findByRoom_RoomIdOrderBySentAtAsc(int roomId);

    // 안 읽은 메시지 수(알림 배지) 표시
    int countByRoom_RoomIdAndSender_UserIdNotAndIsReadFalse(int roomId, int senderId);

    // 채팅방 입장 시 읽음 처리
    @Modifying(clearAutomatically = true)
    @Query("""
        update ChatMessage m
           set m.isRead         = true
         where m.room.roomId    = :roomId
           and m.sender.userId <> :loginUserId
           and m.isRead         = false
    """)
    void markMessagesAsRead(@Param("roomId") int roomId
                          , @Param("loginUserId") int loginUserId
    );

}