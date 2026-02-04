import { useEffect, useState, useCallback, useRef } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import type { Notification } from "../api/notification";

// Vite 프록시를 통해 연결 (/ws -> 백엔드로 프록시됨)
const WEBSOCKET_URL = `${window.location.protocol}//${window.location.host}/ws`;

export const useNotificationWebSocket = (userId: number | null) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const clientRef = useRef<Client | null>(null);

  const handleNewNotification = useCallback((notification: Notification) => {
    setNotifications((prev) => [notification, ...prev]);
    if (!notification.isRead) {
      setUnreadCount((prev) => prev + 1);
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      console.log("[WebSocket] No userId, skipping connection");
      return;
    }

    console.log("[WebSocket] Initializing connection for userId:", userId);
    console.log("[WebSocket] Target URL:", WEBSOCKET_URL);

    // JWT 토큰 가져오기
    const token = localStorage.getItem("accessToken");
    if (!token) {
      console.warn("[WebSocket] No access token found, skipping connection");
      return;
    }

    // STOMP 클라이언트 생성
    const client = new Client({
      webSocketFactory: () => new SockJS(WEBSOCKET_URL),
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: (str) => {
        console.log("[WebSocket Debug]", str);
      },
      onConnect: () => {
        console.log("[WebSocket] Connected successfully");
        console.log("[WebSocket] Subscribing to topic:", `/topic/notifications/${userId}`);

        // 사용자별 알림 토픽 구독
        client.subscribe(`/topic/notifications/${userId}`, (message) => {
          console.log("[WebSocket] Message received:", message.body);
          const notification: Notification = JSON.parse(message.body);
          console.log("[WebSocket] Parsed notification:", notification);
          handleNewNotification(notification);
        });
      },
      onStompError: (frame) => {
        console.error("[WebSocket] STOMP Error:", frame.headers["message"]);
        console.error("[WebSocket] Details:", frame.body);
      },
      onWebSocketClose: () => {
        console.log("[WebSocket] Connection closed");
      },
    });

    client.activate();
    clientRef.current = client;
    console.log("[WebSocket] Client activated");

    return () => {
      if (clientRef.current) {
        clientRef.current.deactivate();
        console.log("[WebSocket] Disconnected");
      }
    };
  }, [userId, handleNewNotification]);

  return {
    notifications,
    unreadCount,
    setUnreadCount,
  };
};
