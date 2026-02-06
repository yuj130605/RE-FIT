import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router";
import { ChevronLeft, Send, MoreVertical } from "lucide-react";
import { enterChatRoomApi, getChatMessagesApi, leaveChatRoomApi } from "@/api/chat";
import { getMyClothesApi } from "@/api/clothes";
import type { ChatRoomResponse, ChatMessageResponse } from "@/types/chat";
import type { MyClothes } from "@/types/clothes";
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
  const [otherUserId, setOtherUserId] = useState<number | null>(null);
  const [showMenu, setShowMenu] = useState(false);

  // Item Mention State
  const [mentionItems, setMentionItems] = useState<MyClothes.Item[]>([]);
  const [filteredItems, setFilteredItems] = useState<MyClothes.Item[]>([]);
  const [showItemSelector, setShowItemSelector] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");

  const menuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [hasMore, setHasMore] = useState(true);
  const [isFetchingOlder, setIsFetchingOlder] = useState(false);
  const isInitialLoad = useRef(true);
  const lastMessageIdRef = useRef<number | string | null>(null);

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
          isRead: m.isRead,
        }));
        // sort by sentAt ascending
        mapped.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
        setMessages(mapped);
        setHasMore(response.messages.length >= 50);
        isInitialLoad.current = true;

        let otherName = response.otherUser?.nickname ?? "채팅 상대";
        if (response.otherUser?.userId === currentUserId) {
          const otherFromMessages = response.messages.find(m => m.senderId !== currentUserId);
          if (otherFromMessages && otherFromMessages.senderNickname) otherName = otherFromMessages.senderNickname;
          // Note: In this case getting otherUserId is tricky if not explicitly separate.
          // Assuming enterChatRoomApi correctly returns the *other* user in otherUser field usually.
        } else {
          setOtherUserId(response.otherUser.userId);
        }
        setOtherUserName(otherName);
      } catch (error) {
        setMessages([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();

    const sockEndpoint = "/ws";

    const client = new Client({
      webSocketFactory: () => new SockJS(sockEndpoint),
      connectHeaders: {
        Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
      },
      reconnectDelay: 5000,
      onConnect: () => {
        if (!roomId) return;

        // 입장 시 읽음 처리 요청
        client.publish({
          destination: "/app/chats/read",
          body: JSON.stringify({ roomId: Number(roomId) }),
        });

        client.subscribe(`/topic/chat/room/${roomId}`, (msg) => {
          try {
            const body = JSON.parse(msg.body);

            // 1. 읽음 이벤트 처리 (READ)
            if (body.type === "READ") {
              if (currentUserId !== null && body.readerId !== currentUserId) {
                setMessages(prev => prev.map(m => m.isMine ? { ...m, isRead: true } : m));
              }
              return;
            }

            // 2. 에러 메시지 처리 (ERROR)
            if (body.type === "ERROR") {
              alert(body.message);
              return;
            }

            // 2. 일반 메시지 처리
            const chatMsg = body as ChatMessageResponse;
            const incoming: LocalMessage = {
              messageId: chatMsg.messageId,
              isMine: currentUserId !== null && chatMsg.senderId === currentUserId,
              content: chatMsg.content,
              sentAt: chatMsg.sentAt,
              isRead: chatMsg.isRead || (currentUserId !== null && chatMsg.senderId !== currentUserId),
            };

            // 만약 상대방 메시지라면 즉시 읽음 처리 패킷 전송
            if (currentUserId !== null && chatMsg.senderId !== currentUserId) {
              client.publish({
                destination: "/app/chats/read",
                body: JSON.stringify({ roomId: Number(roomId) }),
              });
            }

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
      onWebSocketError: (evt) => {
        console.warn('WebSocket error', evt);
      },
      onStompError: (frame) => {
        console.warn('STOMP error', frame);
      },
    });

    stompRef.current = client;
    try {
      client.activate();
    } catch (e) {
      // ignore
    }

    return () => {
      try {
        stompRef.current?.deactivate();
      } catch (e) {
        // ignore
      }
    };
  }, [roomId, currentUserId]);

  useEffect(() => {
    if (otherUserId) {
      // Fetch other user's clothes for mention capability
      getMyClothesApi(otherUserId, { page: 0, size: 50 })
        .then(res => {
          setMentionItems(res.items);
          setFilteredItems(res.items);
        })
        .catch(err => console.error("Failed to fetch other user's clothes", err));
    }
  }, [otherUserId]);

  useEffect(() => {
    if (mentionQuery) {
      const lower = mentionQuery.toLowerCase();
      setFilteredItems(mentionItems.filter(item => item?.productName?.toLowerCase().includes(lower)));
    } else {
      setFilteredItems(mentionItems);
    }
  }, [mentionQuery, mentionItems]);

  useEffect(() => {
    // ... start of existing useEffect for scroll logic
    if (messages.length === 0) return;

    if (isInitialLoad.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
      isInitialLoad.current = false;
      lastMessageIdRef.current = messages[messages.length - 1].messageId;
      return;
    }

    const currentLastMessage = messages[messages.length - 1];
    const isNewMessageAdded = currentLastMessage && currentLastMessage.messageId !== lastMessageIdRef.current;

    // 새 메시지가 추가되었을 때만 하단 스크롤 판단
    if (isNewMessageAdded && !isFetchingOlder) {
      const container = scrollContainerRef.current;
      if (container) {
        const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;
        const isMine = currentLastMessage.isMine;

        if (isMine || isNearBottom) {
          messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
      }
      lastMessageIdRef.current = currentLastMessage.messageId;
    }
  }, [messages, isFetchingOlder]);

  // Visual Viewport & Focus Logic - 키보드가 올라올 때 스크롤만 조정
  useEffect(() => {
    const handleVisualViewportChange = () => {
      // 키보드가 올라오거나 내려갈 때 마지막 메시지가 보이도록 스크롤 조정
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleVisualViewportChange);
    }

    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", handleVisualViewportChange);
      }
    };
  }, []);

  const handleInputFocus = () => {
    // 키보드 애니메이션 시간을 고려하여 지연 실행
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 300);
  };

  const loadMoreMessages = async () => {
    if (!roomId || !hasMore || isFetchingOlder) return;

    const oldestMessage = messages[0];
    if (!oldestMessage || typeof oldestMessage.messageId === 'string') return;

    setIsFetchingOlder(true);
    const container = scrollContainerRef.current;
    const previousScrollHeight = container?.scrollHeight || 0;

    try {
      const olderMessages = await getChatMessagesApi(Number(roomId), oldestMessage.messageId, 50);

      if (olderMessages.length === 0) {
        setHasMore(false);
        return;
      }

      const mapped = olderMessages.map((m: ChatMessageResponse) => ({
        messageId: m.messageId,
        isMine: currentUserId !== null && m.senderId === currentUserId,
        content: m.content,
        sentAt: m.sentAt,
        isRead: m.isRead,
      }));

      setMessages(prev => {
        const existingIds = new Set(prev.map((m: LocalMessage) => m.messageId));
        const newOnes = mapped.filter((m: LocalMessage) => !existingIds.has(m.messageId));
        const combined = [...newOnes, ...prev];
        combined.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
        return combined;
      });

      setHasMore(olderMessages.length >= 50);

      requestAnimationFrame(() => {
        if (container) {
          const newScrollHeight = container.scrollHeight;
          container.scrollTop = newScrollHeight - previousScrollHeight;
        }
      });

    } catch (error) {
      console.error("Failed to load older messages", error);
    } finally {
      setIsFetchingOlder(false);
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollTop <= 50 && hasMore && !isFetchingOlder && messages.length > 0) {
      loadMoreMessages();
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    setNewMessage("");

    try {
      const client = stompRef.current;
      if (client && client.connected) {
        const payload = JSON.stringify({ roomId: Number(roomId), message: newMessage });
        client.publish({ destination: "/app/chats/send", body: payload });
      }
    } catch (e) {
      // ignore
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // 메뉴 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLeaveChatRoom = async () => {
    if (!roomId) return;
    if (confirm("채팅방을 나가시겠습니까?")) {
      try {
        await leaveChatRoomApi(Number(roomId));
        navigate("/chat");
      } catch (error) {
        console.error("Failed to leave chat room", error);
        alert("채팅방 나가기에 실패했습니다.");
      }
    }
  };

  const handleViewCloset = () => {
    if (otherUserId) {
      navigate(`/closet/${otherUserId}`);
    } else {
      alert("상대방 정보를 찾을 수 없습니다.");
    }
    setShowMenu(false);
  };

  const renderMessageContent = (content: string) => {
    // Regex matches [@Name](item:ID) or [@Name](item:ID__IMG__URL)
    const regex = /\[@(.*?)\]\(item:(\d+)(?:__IMG__(.*?))?\)/g;
    const parts: React.ReactNode[] = [];
    const images: { id: string; url: string; name: string }[] = [];

    let lastIndex = 0;
    let match;

    while ((match = regex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push(content.substring(lastIndex, match.index));
      }
      const name = match[1];
      const itemId = match[2];
      const imageUrl = match[3]; // Capture group 3 is the URL if present

      parts.push(
        <span
          key={`link-${match.index}`}
          onClick={() => navigate(`/product/${itemId}`)}
          className="text-[#212E38] hover:underline cursor-pointer font-medium"
        >
          {name && name !== 'null' ? `@${name}` : '@'}
        </span>
      );

      if (imageUrl) {
        images.push({ id: itemId, url: imageUrl, name });
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < content.length) {
      parts.push(content.substring(lastIndex));
    }

    // Append images at the bottom if any
    if (images.length > 0) {
      parts.push(
        <div key="images-container" className="mt-2 flex flex-col gap-2">
          {images.map((img, idx) => (
            <div
              key={`img-${idx}`}
              className="flex items-center gap-3 p-2 bg-gray-50/50 rounded-lg border border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors"
              onClick={() => navigate(`/product/${img.id}`)}
            >
              <div className="w-12 h-12 rounded-md overflow-hidden bg-gray-200 flex-shrink-0">
                <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 mb-0.5">옷 바로가기</p>
                <p className="text-sm font-medium text-gray-900 truncate">{img.name && img.name !== 'null' ? img.name : '옷'}</p>
              </div>
            </div>
          ))}
        </div>
      );
    }

    return parts.length > 0 ? parts : content;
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
    <div
      className="bg-gray-50 max-w-md mx-auto flex flex-col overflow-hidden fixed inset-0"
      style={{ height: '100dvh' }}
    >
      {/* Header */}
      <header className="flex-none bg-white border-b border-gray-100 z-10">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3 flex-1">
            <button
              onClick={() => {
                if (window.history.state && window.history.state.idx > 0) {
                  navigate(-1);
                } else {
                  navigate("/home", { replace: true });
                }
              }}
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
            >
              <ChevronLeft className="w-6 h-6 text-gray-900" />
            </button>

            <div className="w-10 h-10 bg-gradient-to-br from-[#54738C] to-[#2281B9] rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-lg font-semibold text-white">
                {otherUserName && otherUserName !== 'null' ? otherUserName[0] : '?'}
              </span>
            </div>

            <div>
              <h1 className="text-base font-semibold text-gray-900">
                {otherUserName && otherUserName !== 'null' ? otherUserName : '채팅 상대'}
              </h1>
            </div>
          </div>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
            >
              <MoreVertical className="w-5 h-5 text-gray-900" />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-12 bg-white rounded-xl shadow-lg border border-gray-200 py-2 min-w-[160px] z-50">
                <button
                  onClick={handleViewCloset}
                  className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  상대 옷장 보기
                </button>
                <button
                  onClick={handleLeaveChatRoom}
                  className="w-full px-4 py-3 text-left text-sm text-red-500 hover:bg-gray-100 transition-colors"
                >
                  채팅방 나가기
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Messages */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 flex flex-col scrollbar-hide"
        style={{ minHeight: 0 }}
      >
        <div className="flex-1" />
        <div className="space-y-4 py-4">
          {isFetchingOlder && (
            <div className="flex justify-center py-2">
              <div className="w-5 h-5 border-2 border-gray-300 border-t-[#54738C] rounded-full animate-spin" />
            </div>
          )}
          {messages.map((msg, index) => {
            const isMyMessage = msg.isMine;

            return (
              <div
                key={msg.messageId}
                className={`flex items-end gap-2 mb-4 ${isMyMessage ? "justify-end" : "justify-start"}`}
              >
                {isMyMessage ? (
                  <>
                    <div className="flex flex-col items-end justify-end pb-0.5 gap-0.5">
                      {!msg.isRead && (
                        <span className="text-[10px] text-[#FACC15] font-bold leading-none">1</span>
                      )}
                      <span className="text-[10px] text-gray-400 leading-none whitespace-nowrap">
                        {formatMessageTime(msg.sentAt)}
                      </span>
                    </div>
                    <div className="bg-[#7691A3] text-white rounded-[20px] rounded-tr-[4px] px-4 py-2.5 shadow-sm text-[15px] max-w-[70%] break-all">
                      {renderMessageContent(msg.content)}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-white text-gray-900 border border-gray-200 rounded-[20px] rounded-tl-[4px] px-4 py-2.5 shadow-sm text-[15px] max-w-[70%] break-all">
                      {renderMessageContent(msg.content)}
                    </div>
                    <div className="flex flex-col items-start justify-end pb-0.5 gap-0.5">
                      <span className="text-[10px] text-gray-400 leading-none whitespace-nowrap">
                        {formatMessageTime(msg.sentAt)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-none bg-white border-t border-gray-200 p-4 z-10">
        <div className="flex items-center gap-2">

          <div className="flex-1 relative">
            {showItemSelector && filteredItems.length > 0 && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-xl shadow-lg border border-gray-200 max-h-48 overflow-y-auto z-50">
                <div className="p-2 text-xs text-gray-500 border-b border-gray-100">
                  {otherUserName && otherUserName !== 'null' ? otherUserName : '상대방'}님의 아이템 선택
                </div>
                {filteredItems.map(item => (
                  <button
                    key={item.clothesId}
                    onClick={() => {
                      const lastAt = newMessage.lastIndexOf('@');
                      const prefix = newMessage.slice(0, lastAt);
                      // Add image URL to the payload
                      const pName = item.productName || '';
                      setNewMessage(`${prefix}[@${pName}](item:${item.clothesId}__IMG__${item.imageUrl}) `);
                      setShowItemSelector(false);
                      setMentionQuery("");
                    }}
                    className="w-full flex items-center gap-3 p-2 hover:bg-gray-50 transition-colors text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                      <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                    </div>
                    <span className="text-sm text-gray-900 truncate">{item.productName || '상품명 없음'}</span>
                  </button>
                ))}
              </div>
            )}
            <textarea
              value={newMessage}
              maxLength={500}
              onChange={(e) => {
                const val = e.target.value;
                if (val.length > 500) return;
                setNewMessage(val);

                const lastAt = val.lastIndexOf('@');
                if (lastAt !== -1) {
                  const query = val.slice(lastAt + 1);
                  if (/\s/.test(query)) {
                    setShowItemSelector(false);
                    setMentionQuery("");
                  } else {
                    setShowItemSelector(true);
                    setMentionQuery(query);
                  }
                } else {
                  setShowItemSelector(false);
                  setMentionQuery("");
                }
              }}
              onKeyPress={handleKeyPress}
              placeholder="내용을 입력하세요 (@로 상대의 옷을 가져올 수 있어요)"
              className="w-full px-4 py-[10px] border border-gray-300 rounded-[24px] resize-none focus:outline-none focus:ring-2 focus:ring-[#7691A3] max-h-24 bg-gray-50 text-sm"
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
              onFocus={handleInputFocus}
              onClick={handleInputFocus}
            />
          </div>

          <button
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className={`w-[44px] h-[44px] flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${newMessage.trim()
              ? "bg-[#2281B9] text-white hover:bg-[#1a6a96]"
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
