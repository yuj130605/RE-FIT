import { api } from "@/api/axios";
import type {
  ChatRoomCreateRequest,
  ChatRoomCreateResponse,
  ChatRoomSummaryDto,
  ChatRoomResponse,
} from "@/types/chat";

/**
 * 채팅방 생성
 * POST /api/chats
 */
export const createChatRoomApi = async (
  payload: ChatRoomCreateRequest,
): Promise<ChatRoomCreateResponse> => {
  const { data } = await api.post<ChatRoomCreateResponse>(
    "/chats",
    payload,
  );
  return data;
};

/**
 * 채팅방 목록 조회
 * GET /api/chats
 */
export const getChatRoomsApi = async (): Promise<
  ChatRoomSummaryDto[]
> => {
  const { data } = await api.get<ChatRoomSummaryDto[]>(
    "/chats",
  );
  return data;
};

/**
 * 채팅방 입장 (메시지 조회)
 * GET /api/chats/{roomId}
 */
export const enterChatRoomApi = async (
  roomId: number,
): Promise<ChatRoomResponse> => {
  const { data } = await api.get<ChatRoomResponse>(
    `/chats/${roomId}`,
  );
  return data;
};

/**
 * 채팅방 나가기
 * DELETE /api/chats/{roomId}
 */
export const leaveChatRoomApi = async (
  roomId: number,
): Promise<void> => {
  await api.delete(`/chats/${roomId}`);
};
