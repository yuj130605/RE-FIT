package com.ssafy.refit.domain.chat.repository;

import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryRow;
import com.ssafy.refit.domain.chat.entity.ChatRoom;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Integer> {

	Optional<ChatRoom> findByUser1_UserIdAndUser2_UserId(Integer user1Id, Integer user2Id);

	@Query("""

			SELECT new com.ssafy.refit.domain.chat.dto.ChatRoomSummaryRow(
			r.roomId,
			CASE
				WHEN r.user1.userId = :loginUserId THEN r.user2.userId
				ELSE r.user1.userId
			END,
			CASE
				WHEN r.user1.userId = :loginUserId THEN r.user2.nickname
				ELSE r.user1.nickname
			END,
			lm.messageId,
			lm.message,
			lm.sentAt,
			(
				SELECT COUNT(m)
				FROM ChatMessage m
				WHERE m.room = r
				  AND m.isRead = false
				  AND m.sender.userId <> :loginUserId
			)
		FROM ChatRoom r
		LEFT JOIN ChatMessage lm
			ON lm.room = r
		   AND lm.messageId = (
				SELECT MAX(m2.messageId)
				FROM ChatMessage m2
				WHERE m2.room = r
		   )
		WHERE
			(r.user1.userId = :loginUserId AND r.leaveStatus NOT IN (1, 3))
		 OR (r.user2.userId = :loginUserId AND r.leaveStatus NOT IN (2, 3))
		""")
	List<ChatRoomSummaryRow> findChatRoomSummaryRows(@Param("loginUserId") Integer loginUserId);
	}
