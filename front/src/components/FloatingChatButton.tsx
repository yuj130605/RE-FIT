import { useState, useEffect, useRef } from "react";
import { MessageCircle } from "lucide-react";
import { useNavigate } from "react-router";
import { useSelector } from "react-redux";
import { getChatRoomsApi } from "@/api/chat";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

interface FloatingChatButtonProps {
  unreadCount?: number;
}

export default function FloatingChatButton({
  unreadCount: propUnreadCount,
}: FloatingChatButtonProps) {
  const navigate = useNavigate();
  const isAuthenticated = useSelector((s: any) => s.auth?.isAuthenticated);
  const userId = useSelector((s: any) => s.auth?.userId);
  const [internalUnread, setInternalUnread] = useState(0);
  const stompRef = useRef<Client | null>(null);

  const fetchUnread = async () => {
    try {
      const rooms = await getChatRoomsApi();
      const total = rooms.reduce((sum, r) => sum + (Number(r.unreadCount) || 0), 0);
      setInternalUnread(total);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    if (!userId) return;

    fetchUnread();

    const client = new Client({
      webSocketFactory: () => new SockJS("/ws"),
      connectHeaders: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
      onConnect: () => {
        client.subscribe(`/topic/chat/rooms/${userId}`, () => {
          fetchUnread();
        });
      },
      reconnectDelay: 5000,
    });

    stompRef.current = client;
    client.activate();

    return () => {
      stompRef.current?.deactivate();
    };
  }, [userId]);

  const displayCount = propUnreadCount !== undefined ? propUnreadCount : internalUnread;

  // 로그인하지 않은 경우 버튼을 표시하지 않음
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="fixed bottom-0 w-full max-w-md left-1/2 -translate-x-1/2 pointer-events-none z-[9999] h-0 overflow-visible">
      <button
        onClick={() => navigate("/chat")}
        className="absolute bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full flex items-center justify-center shadow-lg hover:bg-[#435c70] transition-colors pointer-events-auto"
      >
        <MessageCircle className="w-6 h-6 text-white" />
        {displayCount > 0 && (
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#F57F7A] rounded-full flex items-center justify-center">
            <span className="text-xs text-white font-bold">
              {displayCount > 99 ? "99+" : displayCount}
            </span>
          </div>
        )}
      </button>
    </div>
  );
}