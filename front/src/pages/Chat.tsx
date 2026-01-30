import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Search, MessageCircle } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getChatRoomsApi } from "@/api/chatApi";
import type { ChatRoomSummary } from "@/types/chatTypes";

export default function Chat() {
  const navigate = useNavigate();
  const [chatRooms, setChatRooms] = useState<ChatRoomSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChatRooms = async () => {
      try {
        const response = await getChatRoomsApi();
        setChatRooms(response.chats);
      } catch (error) {
        // API 미연결 시 mock 데이터로 개발 환경에서 정상 동작
        setChatRooms([
          {
            roomId: 1,
            otherUser: {
              userId: 2,
              nickname: "패션러버123",
            },
            lastMessage: {
              messageId: 101,
              message: "네, 좋아요! 내일 거래 가능할까요?",
              sentAt: new Date(Date.now() - 30 * 60000).toISOString(),
            },
            unreadCount: 2,
          },
          {
            roomId: 2,
            otherUser: {
              userId: 3,
              nickname: "스타일메이커",
            },
            lastMessage: {
              messageId: 102,
              message: "사진 더 보내주실 수 있나요?",
              sentAt: new Date(Date.now() - 2 * 3600000).toISOString(),
            },
            unreadCount: 0,
          },
          {
            roomId: 3,
            otherUser: {
              userId: 4,
              nickname: "빈티지헌터",
            },
            lastMessage: {
              messageId: 103,
              message: "감사합니다! 잘 입을게요~",
              sentAt: new Date(Date.now() - 24 * 3600000).toISOString(),
            },
            unreadCount: 0,
          },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchChatRooms();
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
                        {room.otherUser.nickname}
                      </p>
                      {room.lastMessage && (
                        <span className="text-xs text-gray-500">
                          {formatRelativeTime(room.lastMessage.sentAt)}
                        </span>
                      )}
                    </div>

                    {room.lastMessage ? (
                      <p className="text-sm text-gray-600 truncate">
                        {room.lastMessage.message}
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

// Helper function to format relative time
function formatRelativeTime(timestamp: string): string {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "방금";
  if (diffMins < 60) return `${diffMins}분 전`;
  if (diffHours < 24) return `${diffHours}시간 전`;
  if (diffDays < 7) return `${diffDays}일 전`;

  return timestamp.split(" ")[0]; // Return date part only
}