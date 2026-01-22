package com.ssafy.refit.domain.chat.dto.response;

import com.ssafy.refit.domain.chat.dto.ChatMessageHistoryDto;
import com.ssafy.refit.domain.chat.dto.ChatUserDto;
import com.ssafy.refit.domain.chat.entity.ChatMessage;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponse {

    private int roomId;
    private ChatUserDto otherUser;
    private List<ChatMessageHistoryDto> messages;

}
