package com.ssafy.refit.domain.chat.dto.response;

import com.ssafy.refit.domain.chat.dto.ChatUserDto;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatRoomResponse {

    // 채팅방 입장용

    private Integer roomId;
    private ChatUserDto otherUser;
    private List<ChatMessageResponse> messages;
}
