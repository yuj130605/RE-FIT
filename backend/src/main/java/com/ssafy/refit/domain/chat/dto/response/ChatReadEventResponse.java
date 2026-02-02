package com.ssafy.refit.domain.chat.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ChatReadEventResponse {
    private String type = "READ";
    private Integer roomId;
    private Integer readerId;

    public ChatReadEventResponse(Integer roomId, Integer readerId) {
        this.roomId = roomId;
        this.readerId = readerId;
    }
}
