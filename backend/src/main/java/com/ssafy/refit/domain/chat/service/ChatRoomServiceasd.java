package com.ssafy.refit.domain.chat.service;

import com.ssafy.refit.domain.chat.dto.request.ChatRoomCreateRequest;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomCreateResponse;
import com.ssafy.refit.domain.chat.dto.response.ChatRoomResponse;
import com.ssafy.refit.domain.chat.dto.ChatRoomSummaryDto;
import com.ssafy.refit.domain.user.dto.SessionUser;

import java.util.List;

public interface ChatRoomServiceasd {

    /** 채팅방 생성 */
    ChatRoomCreateResponse createChatRoom(SessionUser loginUser
                                        , ChatRoomCreateRequest request
    );

    /** 내가 속한 채팅방 목록 */
    List<ChatRoomSummaryDto> getChatRooms(SessionUser loginUser);

    /** 채팅방 입장 (단건 조회) */
    ChatRoomResponse enterChatRoom(SessionUser loginUser
                                 , Integer roomId
    );

    /** 채팅방 나가기 */
    void leaveChatRoom(SessionUser loginUser
                     , Integer roomId
    );
}
