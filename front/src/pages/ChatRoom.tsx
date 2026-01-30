import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router";
import { ChevronLeft, Send, Image as ImageIcon, MoreVertical } from "lucide-react";
import { getChatHistoryApi, sendMessageApi } from "@/api/chatApi";
import type { ChatMessage } from "@/types/chatTypes";

export default function ChatRoom() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [otherUserName, setOtherUserName] = useState("채팅 상대");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const response = await getChatHistoryApi(Number(roomId), 1); // Using 1 as current user ID for mock/test
        setMessages(response.messages);
        setOtherUserName(response.otherUser.nickname || "채팅 상대");
      } catch (error) {
        // API 미연결 시 mock 데이터
        setMessages([
          {
            messageId: 1,
            isMine: false,
            content: "안녕하세요! 나이키 에어포스 구매하고 싶어요",
            sentAt: new Date(Date.now() - 3600000).toISOString(),
            isRead: true,
          },
          {
            messageId: 2,
            isMine: true,
            content: "네 안녕하세요! 관심 가져주셔서 감사합니다",
            sentAt: new Date(Date.now() - 3500000).toISOString(),
            isRead: true,
          },
          {
            messageId: 3,
            isMine: false,
            content: "상품 상태는 어떤가요?",
            sentAt: new Date(Date.now() - 3400000).toISOString(),
            isRead: true,
          },
          {
            messageId: 4,
            isMine: true,
            content: "거의 새것과 같아요. 몇 번 신지 않았습니다",
            sentAt: new Date(Date.now() - 3300000).toISOString(),
            isRead: true,
          },
          {
            messageId: 5,
            isMine: false,
            content: "네, 좋아요! 내일 거래 가능할까요?",
            sentAt: new Date(Date.now() - 1800000).toISOString(),
            isRead: true,
          },
        ]);
        setOtherUserName("패션러버123");
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [roomId]);

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    const tempMessage: ChatMessage = {
      messageId: Date.now(),
      isMine: true,
      content: newMessage,
      sentAt: new Date().toISOString(),
      isRead: false,
    };

    setMessages([...messages, tempMessage]);
    setNewMessage("");

    try {
      await sendMessageApi(Number(roomId), { message: newMessage });
    } catch (error) {
      // Mock: message already added
      console.log("Message sent (mock)");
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

function formatMessageTime(timestamp: string): string {
  const date = new Date(timestamp);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "오후" : "오전";
  const displayHours = hours % 12 || 12;
  const displayMinutes = minutes < 10 ? `0${minutes}` : minutes;
  return `${ampm} ${displayHours}:${displayMinutes}`;
}
