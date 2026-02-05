import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { MessageCircle } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getChatRoomsApi } from "@/api/chat";
import type { ChatRoomSummaryDto, ChatRoomSummaryUpdateDto } from "@/types/chat";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { useSelector } from "react-redux";
import { formatRelativeTime } from "@/utils/dateUtils";

export default function Chat() {
  const navigate = useNavigate();
  const [chatRooms, setChatRooms] = useState<ChatRoomSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const stompRef = useRef<Client | null>(null);
  const userId = useSelector((s: any) => s.auth?.userId) as number | null;

  useEffect(() => {
    const fetchChatRooms = async () => {
      try {
        const response = await getChatRoomsApi();
        // API returns an array of ChatRoomSummaryDto
        setChatRooms(response);
      } catch (error) {
        // API 실패시 빈 배열로 처리 (목업 제거)
        // API 실패시 빈 배열
        setChatRooms([]);
      } finally {
        setLoading(false);
      }
    };

    fetchChatRooms();
    // subscribe to summary updates for this user
    if (!userId) return;

    const client = new Client({
      webSocketFactory: () => new SockJS("/ws"),
      connectHeaders: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe(`/topic/chat/rooms/${userId}`, (msg) => {
          try {
            const body = JSON.parse(msg.body) as ChatRoomSummaryUpdateDto;
            setChatRooms((prev) => {
              const found = prev.findIndex((r) => r.roomId === body.roomId);
              const updated: ChatRoomSummaryDto[] = prev.map((r) => ({ ...r }));
              if (found !== -1) {
                // update existing
                const existing = updated[found];
                existing.lastMessage = {
                  messageId: 0,
                  message: body.lastMessage || existing.lastMessage?.message || "",
                  sentAt: body.sentAt || existing.lastMessage?.sentAt || new Date().toISOString(),
                };
                existing.unreadCount = body.unreadCount;
                // move to top
                updated.splice(found, 1);
                updated.unshift(existing);
              } else {
                // new room summary pushed; create minimal entry
                updated.unshift({
                  roomId: body.roomId,
                  otherUser: body.otherUser,
                  lastMessage: { messageId: 0, message: body.lastMessage, sentAt: body.sentAt },
                  unreadCount: body.unreadCount,
                });
              }
              return updated;
            });
          } catch (e) {
            // ignore malformed message
          }
        });
      },
    });

    stompRef.current = client;
    client.activate();

    return () => {
      try {
        stompRef.current?.deactivate();
      } catch (e) { }
    };
  }, []);

  const handleRoomClick = (roomId: number) => {
    navigate(`/chat/${roomId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 max-w-md mx-auto flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#54738C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">채팅방을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto pb-20">
      {/* Header */}
      <Header title="채팅" showLogo={false} />

      {/* Chat Rooms */}
      <div className="pt-[60px]">
        {chatRooms.length > 0 ? (
          <div className="bg-white mt-2 divide-y divide-gray-100">
            {chatRooms.map((room) => (
              <button
                key={room.roomId}
                onClick={() => handleRoomClick(room.roomId)}
                className="w-full px-6 py-4 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="w-12 h-12 bg-gradient-to-br from-[#54738C] to-[#2281B9] rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-lg font-semibold text-white">
                      {room.otherUser.nickname[0]}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-base font-semibold text-gray-900">
                        {room.otherUser?.nickname}
                      </p>
                      {room.lastMessage?.sentAt && (
                        <span className="text-xs text-gray-500">
                          {formatRelativeTime(room.lastMessage.sentAt)}
                        </span>
                      )}
                    </div>

                    {room.lastMessage ? (
                      <p className="text-sm text-gray-600 truncate">
                        {room.lastMessage.message.replace(/\[@(.*?)\]\(item:.*?\)/g, (_, name) => name ? `옷: ${name}]` : '[옷 바로가기]')}
                      </p>
                    ) : (
                      <p className="text-sm text-gray-400 italic">
                        메시지가 없습니다
                      </p>
                    )}
                  </div>

                  {/* Unread Badge */}
                  {room.unreadCount > 0 && (
                    <div className="w-5 h-5 bg-[#F57F7A] rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xs text-white font-bold">
                        {room.unreadCount > 99 ? "99+" : room.unreadCount}
                      </span>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
              <MessageCircle className="w-12 h-12 text-gray-400" />
            </div>
            <p className="text-lg font-semibold text-gray-900 mb-2">
              아직 채팅 내역이 없습니다
            </p>
            <p className="text-sm text-gray-500 text-center px-8">
              다른 사용자와 거래를 시작하면<br />
              채팅 내역이 여기에 표시됩니다
            </p>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav currentPage="chat" />
    </div>
  );
}
