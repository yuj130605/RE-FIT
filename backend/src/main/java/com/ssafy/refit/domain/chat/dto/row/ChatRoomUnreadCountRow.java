package com.ssafy.refit.domain.chat.dto.row;

public record ChatRoomUnreadCountRow(
        Integer roomId,
        Long unreadCount
) {}
