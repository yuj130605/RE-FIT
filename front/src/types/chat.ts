// 채팅방 생성 요청
export interface ChatRoomCreateRequest {
  otherUserId: number;
}

// 채팅방 생성 응답
export interface ChatRoomCreateResponse {
  roomId: number;
}

// 채팅방 리스트 아이템
export interface ChatUserDto {
  userId: number;
  nickname: string;
}

export interface ChatLastMessageDto {
  messageId: number;
  message: string;
  sentAt: string; // ISO datetime
}

export interface ChatRoomSummaryDto {
  roomId: number;
  otherUser: ChatUserDto;
  lastMessage: ChatLastMessageDto | null;
  unreadCount: number;
}

// 채팅방 요약 업데이트 (STOMP 푸시)
export interface ChatRoomSummaryUpdateDto {
  roomId: number;
  otherUser: ChatUserDto;
  lastMessage: string;
  unreadCount: number;
  sentAt: string;
}

// 채팅방 요약 업데이트 (목록 갱신용)
export interface ChatRoomSummaryUpdateDto {
  roomId: number;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

// 채팅방 입장 응답
export interface ChatRoomResponse {
  roomId: number;
  otherUser: ChatUserDto;
  messages: ChatMessageResponse[];
}

// 메시지 전송 요청 (STOMP)
export interface ChatMessageSendRequest {
  roomId: number;
  message: string;
}

// 메시지 응답
export interface ChatMessageResponse {
  messageId: number;
  roomId: number;
  senderId: number;
  senderNickname: string;
  content: string;
  isRead: boolean;
  sentAt: string;
}

// 읽음 이벤트 응답 (STOMP)
export interface ChatReadEvent {
  type: "READ";
  roomId: number;
  readerId: number;
}
