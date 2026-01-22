package com.ssafy.refit.domain.chat.repository;

import com.ssafy.refit.domain.chat.entity.ChatRoom;

import com.ssafy.refit.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Integer> {

	/** 두 사용자 간 1:1 채팅방 단건 조회  */
	Optional<ChatRoom> findByUser1_UserIdAndUser2_UserId(int user1Id, int user2Id);

	/** 내가 속한 채팅방 목록 조회  */
	List<ChatRoom> findByUser1OrUser2(User user1, User user2);


}
