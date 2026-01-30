import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router";
import { ChevronLeft, Send, Image as ImageIcon, MoreVertical } from "lucide-react";
import { enterChatRoomApi } from "@/api/chat";
import type { ChatRoomResponse, ChatMessageResponse } from "@/types/chat";
import { useSelector } from "react-redux";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { formatMessageTime } from "@/utils/dateUtils";

export default function ChatRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  type LocalMessage = {
    messageId: number | string;
    isMine: boolean;
    content: string;
    sentAt: string;
    isRead?: boolean;
  };

  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const stompRef = useRef<Client | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [otherUserName, setOtherUserName] = useState("채팅 상대");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUserId = useSelector((s: any) => s.auth?.userId) as number | null;

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const response: ChatRoomResponse = await enterChatRoomApi(Number(roomId));
        const mapped = response.messages.map((m: ChatMessageResponse) => ({
          messageId: m.messageId,
          isMine: currentUserId !== null && m.senderId === currentUserId,
          content: m.content,
          sentAt: m.sentAt,
          isRead: true, // treat loaded messages as read locally
        }));
        // sort by sentAt ascending
        mapped.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
        setMessages(mapped);
        // Determine other user's name: backend may return current user as otherUser in some cases,
        // so prefer a message-based lookup when needed.
        let otherName = response.otherUser?.nickname ?? "채팅 상대";
        if (response.otherUser?.userId === currentUserId) {
          const otherFromMessages = response.messages.find(m => m.senderId !== currentUserId);
          if (otherFromMessages && otherFromMessages.senderNickname) otherName = otherFromMessages.senderNickname;
        }
        setOtherUserName(otherName);
      } catch (error) {
        // API 실패 시 빈 메시지 목록으로 처리
        setMessages([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();

    const sockEndpoint = "/ws";
    
    const client = new Client({
      // use webSocketFactory to support SockJS endpoint too. SockJS expects an http(s) URL.
      webSocketFactory: () => new SockJS(sockEndpoint),
      connectHeaders: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
      reconnectDelay: 5000,
      onConnect: () => {
        // subscribe to room topic
        if (!roomId) return;
        client.subscribe(`/topic/chat/room/${roomId}`, (msg) => {
          try {
            const body = JSON.parse(msg.body) as ChatMessageResponse;
            const incoming: LocalMessage = {
              messageId: body.messageId,
              isMine: currentUserId !== null && body.senderId === currentUserId,
              content: body.content,
              sentAt: body.sentAt,
              isRead: body.senderId === currentUserId,
            };
            setMessages((prev) => {
              const next = [...prev, incoming];
              next.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
              return next;
            });
          } catch (e) {
            // ignore parse errors
          }
        });
      },
      // handle low-level websocket errors
      onWebSocketError: (evt) => {
        // show console and allow reconnect attempts
        // eslint-disable-next-line no-console
        console.warn('WebSocket error', evt);
      },
      onStompError: (frame) => {
        // eslint-disable-next-line no-console
        console.warn('STOMP error', frame);
      },
    });

    stompRef.current = client;
    try {
      client.activate();
    } catch (e) {
      // ignore activation errors in dev
    }

    return () => {
      // cleanup stomp
      try {
        stompRef.current?.deactivate();
      } catch (e) {
        /* ignore */
      }
    };
  }, [roomId, currentUserId]);

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    // const tempMessage: LocalMessage = {
    //   messageId: Date.now(),
    //   isMine: true,
    //   content: newMessage,
    //   sentAt: new Date().toISOString(),
    //   isRead: false,
    // };

    // setMessages((prev) => [...prev, tempMessage]);
    setNewMessage("");

    // Sending over STOMP
    try {
      const client = stompRef.current;
      if (client && client.connected) {
        const payload = JSON.stringify({ roomId: Number(roomId), message: newMessage });
        client.publish({ destination: "/app/chats/send", body: payload });
      }
    } catch (e) {
      // ignore send errors; optimistic UI already added
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 max-w-md mx-auto flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#54738C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">채팅을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto flex flex-col">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 max-w-md mx-auto bg-white border-b border-gray-100">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3 flex-1">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-gray-900" />
            </button>

            <div className="w-10 h-10 bg-gradient-to-br from-[#54738C] to-[#2281B9] rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-lg font-semibold text-white">
                {otherUserName[0]}
              </span>
            </div>

            <div>
              <h1 className="text-base font-semibold text-gray-900">
                {otherUserName}
              </h1>
            </div>
          </div>

          <button className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors">
            <MoreVertical className="w-5 h-5 text-gray-900" />
          </button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto pt-[72px] pb-[80px] px-4">
        <div className="space-y-4 py-4">
          {messages.map((msg) => {
            const isMyMessage = msg.isMine;
            return (
              <div
                key={msg.messageId}
                className={`flex ${isMyMessage ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] ${isMyMessage
                      ? "bg-[#54738C] text-white"
                      : "bg-white text-gray-900"
                    } rounded-2xl px-4 py-3 shadow-sm`}
                >
                  <p className="text-sm whitespace-pre-wrap break-words">
                    {msg.content}
                  </p>
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span
                      className={`text-xs ${isMyMessage ? "text-white/70" : "text-gray-500"
                        }`}
                    >
                      {formatMessageTime(msg.sentAt)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 p-4">
        <div className="flex items-end gap-2">
          <button className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-[#54738C] transition-colors flex-shrink-0">
            <ImageIcon className="w-6 h-6" />
          </button>

          <div className="flex-1 relative">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="메시지를 입력하세요..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#54738C] max-h-24"
              rows={1}
              style={{
                minHeight: "44px",
                height: "auto",
              }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "44px";
                target.style.height = `${Math.min(target.scrollHeight, 96)}px`;
              }}
            />
          </div>

          <button
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className={`w-10 h-10 flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${newMessage.trim()
                ? "bg-[#54738C] text-white hover:bg-[#435c70]"
                : "bg-gray-200 text-gray-400"
              }`}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

