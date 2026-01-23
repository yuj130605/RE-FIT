package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.response.ChatResponse;
import com.ssafy.refit.domain.user.dto.SessionUser;

import java.util.List;

public interface ChatMessageService {

    /** 채팅 전송 */
    void sendMessage(SessionUser loginUser
                   , int roomId
                   , String content
    );

    /** 채팅 가져오기 (페이징) */
    List<ChatResponse> getMessages(SessionUser loginUser
                                 , int roomId
                                 , Long beforeMessageId
                                 , int limit
    );

    /** 채팅 읽음 처리 */
    void markAsRead(SessionUser loginUser
                  , int roomId
    );
}