package com.ssafy.refit.domain.chat.dto;

import com.ssafy.refit.domain.chat.dto.ChatLastMessageDto;
import com.ssafy.refit.domain.chat.dto.ChatUserDto;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatRoomSummaryDto {

    private int roomId;
    private ChatUserDto otherUser;
    private ChatLastMessageDto lastMessage;
    private int unreadCount;
}