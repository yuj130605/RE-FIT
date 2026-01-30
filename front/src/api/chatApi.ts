import { api } from "@/api/axios";
import type {
  ChatRoomListResponse,
  CreateChatRoomPayload,
  CreateChatRoomResponse,
  ChatHistory,
  SendMessagePayload,
} from "@/types/chatTypes";
import { mapChatHistory } from "@/features/chat/mapper";

/**
 * 채팅방 목록 조회
 * GET /api/chats
 */
export const getChatRoomsApi =
  async (): Promise<ChatRoomListResponse> => {
    const { data } =
      await api.get<ChatRoomListResponse>("/api/chats");
    return data;
  };

/**
 * 채팅방 생성
 * POST /api/chats
 */
export const createChatRoomApi = async (
  payload: CreateChatRoomPayload,
): Promise<CreateChatRoomResponse> => {
  const { data } = await api.post<CreateChatRoomResponse>(
    "/api/chats",
    payload,
  );
  return data;
};

/**
 * 채팅 기록 조회
 * GET /api/chats/{roomId}
 */
export const getChatHistoryApi = async (
  roomId: number,
  myUserId: number,
): Promise<ChatHistory> => {
  const { data } = await api.get(`/api/chats/${roomId}`);
  return mapChatHistory(data, myUserId);
};

/**
 * 채팅방 나가기
 * DELETE /api/chats/{roomId}
 */
export const leaveChatRoomApi = async (
  roomId: number,
): Promise<void> => {
  await api.delete(`/api/chats/${roomId}`);
};

/**
 * 메시지 전송
 * POST /api/chats/send
 */
export const sendMessageApi = async (
  roomId: number,
  payload: SendMessagePayload,
): Promise<void> => {
  await api.post("/api/chats/send", {
    roomId,
    ...payload,
  });
};