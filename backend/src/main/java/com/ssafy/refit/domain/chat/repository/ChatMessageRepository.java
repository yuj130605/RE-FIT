package com.ssafy.refit.domain.chat.repository;

import com.ssafy.refit.domain.chat.dto.row.ChatRoomUnreadCountRow;
import com.ssafy.refit.domain.chat.entity.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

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

    @Query("""
    SELECT new com.ssafy.refit.domain.chat.dto.row.ChatRoomUnreadCountRow(
        m.room.roomId,
        COUNT(m)
    )
    FROM ChatMessage m
    WHERE
        m.isRead = false
        AND m.sender.userId <> :loginUserId
        AND m.room.roomId IN :roomIds
    GROUP BY m.room.roomId
""")
    List<ChatRoomUnreadCountRow> countUnreadMessagesByRoomIds(@Param("loginUserId") Integer loginUserId
                                                            , @Param("roomIds") List<Integer> roomIds
    );

    @Query("""
    SELECT COUNT(m)
    FROM ChatMessage m
    WHERE m.room.roomId = :roomId
      AND m.sender.userId <> :userId
      AND m.isRead = false
""")
    long countUnread(@Param("roomId") Integer roomId
                   , @Param("userId") Integer userId);
}