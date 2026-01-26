package com.ssafy.refit.domain.chat.repository;

import com.ssafy.refit.domain.chat.entity.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByRoom_RoomIdOrderByMessageIdDesc(Integer roomId, Pageable pageable);

    List<ChatMessage> findByRoom_RoomIdAndMessageIdLessThanOrderByMessageIdDesc(Integer roomId, Long beforeMessageId, Pageable pageable);

    @Modifying
    @Query("""
        update ChatMessage m
           set m.isRead         = true
         where m.room.roomId    = :roomId
           and m.sender.userId <> :loginUserId
           and m.isRead         = false
    """)
    void markAsRead(@Param("roomId") Integer roomId
                  , @Param("loginUserId") Integer loginUserId);
}