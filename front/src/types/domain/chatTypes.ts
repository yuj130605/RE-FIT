// 채팅방 목록 (요약)
export interface ChatRoomSummary {
  roomId: number
  otherUser: {
    userId: number
    nickname: string
  }
  lastMessage: {
    messageId: number
    message: string
    sentAt: string
  } | null
  unreadCount: number
}

// 채팅방 목록 응답
export interface ChatRoomListResponse {
  chats: ChatRoomSummary[]
}

// 채팅방 생성
export interface CreateChatRoomPayload {
  otherUserId: number
}

export interface CreateChatRoomResponse {
  roomId: number
  otherUser: {
    userId: number
    nickname: string
  }
  createdAt: string
}

// 채팅 메시지
export interface ChatMessage {
  messageId: number
  content: string
  sentAt: string
  isMine: boolean
  isRead: boolean
}

// 채팅 기록
export interface ChatHistory {
  roomId: number
  otherUser: {
    userId: number
    nickname: string
  }
  messages: ChatMessage[]
}

// 채팅방 상세
export interface ChatRoom {
  roomId: number
  createdAt: string
  otherUser: {
    userId: number
    nickname: string
  }
  myStatus: 'ACTIVE' | 'LEFT'
  otherStatus: 'ACTIVE' | 'LEFT'
}

// 메시지 전송
export interface SendMessagePayload {
  message: string
}

////////// 서버 Raw 타입 (서버 응답 그대로)
export interface RawChatMessage {
  messageId: number
  message: string
  senderId: number
  isRead: number
  sentAt: string
}

export interface ChatHistoryRawResponse {
  roomId: number
  otherUser: {
    userId: number
    nickname: string
  }
  messages: RawChatMessage[]
}

export interface RawChatRoom {
  roomId: number
  user1Id: number
  user2Id: number
  leaveStatus: number
  createdAt: string
}