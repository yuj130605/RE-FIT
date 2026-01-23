package com.ssafy.refit.domain.chat.repository;

import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.chat.entity.ChatRoom;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Integer> {

	Optional<ChatRoom> findByUser1_UserIdAndUser2_UserId(int user1Id, int user2Id);

	List<ChatRoom> findByUser1_UserIdOrUser2_UserId(int userId1, int userId2);

}
