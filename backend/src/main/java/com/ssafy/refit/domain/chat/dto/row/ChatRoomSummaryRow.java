package com.ssafy.refit.domain.chat.dto.row;

import java.time.LocalDateTime;

public record ChatRoomSummaryRow(
        Integer roomId,
        Integer otherUserId,
        String otherNickname,
        Long lastMessageId,
        String lastMessage,
        LocalDateTime lastSentAt,
        Long unreadCount
) {}
