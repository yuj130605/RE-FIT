import type {
  ChatHistory,
  ChatMessage,
  ChatRoom,
  ChatHistoryRawResponse,
  RawChatMessage,
  RawChatRoom,
} from '@/types/domain/chatTypes'

export function mapChatHistory(
  raw: ChatHistoryRawResponse,
  myUserId: number
): ChatHistory {
  return {
    roomId: raw.roomId,
    otherUser: raw.otherUser,
    messages: raw.messages.map((msg) =>
      mapChatMessage(msg, myUserId)
    ),
  }
}

function mapChatMessage(
  raw: RawChatMessage,
  myUserId: number
): ChatMessage {
  const isMine = raw.senderId === myUserId

  return {
    messageId: raw.messageId,
    content: raw.message,
    sentAt: raw.sentAt,
    isMine,
    isRead: isMine ? raw.isRead === 1 : true,
  }
}

export function mapChatRoom(
  raw: RawChatRoom,
  myUserId: number
): ChatRoom {
  const isUser1 = raw.user1Id === myUserId

  const user1Left = raw.leaveStatus === 1 || raw.leaveStatus === 3
  const user2Left = raw.leaveStatus === 2 || raw.leaveStatus === 3

  return {
    roomId: raw.roomId,
    createdAt: raw.createdAt,
    otherUser: {
      userId: isUser1 ? raw.user2Id : raw.user1Id,
      nickname: '',
    },
    myStatus:
      (isUser1 ? user1Left : user2Left) ? 'LEFT' : 'ACTIVE',
    otherStatus:
      (isUser1 ? user2Left : user1Left) ? 'LEFT' : 'ACTIVE',
  }
}