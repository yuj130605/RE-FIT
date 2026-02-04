import { useNavigate } from "react-router";
import { useRef } from "react";
import {
  ShoppingBag,
  Gavel,
  Trophy,
  Shirt,
  CheckCircle,
  Clock,
  Check,
} from "lucide-react";
import type { Notification } from "@/api/notification";
import { markNotificationAsReadApi } from "@/api/notification";

interface NotificationDropdownProps {
  notifications: Notification[];
  unreadCount: number;
  onMarkAllAsRead: () => void;
  onClose: () => void;
  onMarkAsRead: (id: number) => void;
  onLoadMore: () => void;
  hasMore: boolean;
  isLoadingMore: boolean;
}

const getNotificationIcon = (type: string) => {
  switch (type) {
    case "PURCHASE_OFFER":
      return <ShoppingBag className="w-5 h-5 text-blue-500" />;
    case "BID_OUTBID":
      return <Gavel className="w-5 h-5 text-orange-500" />;
    case "AUCTION_WON":
      return <Trophy className="w-5 h-5 text-yellow-500" />;
    case "AVATAR_COMPLETE":
    case "FITTING_COMPLETE":
      return <Shirt className="w-5 h-5 text-purple-500" />;
    case "TRADE_SELLER_CONFIRMED":
    case "TRADE_BUYER_CONFIRMED":
    case "TRADE_COMPLETED":
      return <CheckCircle className="w-5 h-5 text-green-500" />;
    default:
      return <Clock className="w-5 h-5 text-gray-500" />;
  }
};

const getTimeAgo = (dateString: string) => {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "방금";
  if (diffInSeconds < 3600)
    return `${Math.floor(diffInSeconds / 60)}분 전`;
  if (diffInSeconds < 86400)
    return `${Math.floor(diffInSeconds / 3600)}시간 전`;
  return `${Math.floor(diffInSeconds / 86400)}일 전`;
};

export default function NotificationDropdown({
  notifications,
  unreadCount,
  onMarkAllAsRead,
  onClose,
  onMarkAsRead,
  onLoadMore,
  hasMore,
  isLoadingMore,
}: NotificationDropdownProps) {
  const navigate = useNavigate();
  const listRef = useRef<HTMLDivElement>(null);

  // 스크롤 이벤트 핸들러
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const scrollBottom = target.scrollHeight - target.scrollTop - target.clientHeight;

    // 하단에서 50px 이내이고, 더 로드할 데이터가 있으며, 현재 로딩 중이 아닐 때
    if (scrollBottom < 50 && hasMore && !isLoadingMore) {
      onLoadMore();
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    // 읽음 처리
    if (!notification.isRead) {
      try {
        await markNotificationAsReadApi(notification.notificationId);
        onMarkAsRead(notification.notificationId);
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      }
    }

    // 알림 타입별 페이지 이동
    switch (notification.type) {
      case "AVATAR_COMPLETE":
        navigate(`/my-page?refresh=${Date.now()}`);
        break;
      case "FITTING_COMPLETE":
        if (notification.relatedId) {
          navigate(`/virtual-fitting?jobId=${notification.relatedId}`);
        } else {
          navigate(`/virtual-fitting`);
        }
        break;
      case "PURCHASE_OFFER":
        navigate(`/purchase-requests`);
        break;
      case "BID_OUTBID":
      case "AUCTION_WON":
        if (notification.relatedId) {
          navigate(`/product/${notification.relatedId}`);
        }
        break;
      case "TRADE_SELLER_CONFIRMED":
        navigate(`/purchase-bids`);
        break;
      case "TRADE_BUYER_CONFIRMED":
        navigate(`/sales-history`);
        break;
      case "TRADE_COMPLETED":
        navigate("/my-closet");
        break;
      default:
        break;
    }

    onClose();
  };

  return (
    <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-lg border border-gray-100 max-h-96 overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <h3 className="font-semibold text-gray-900">
          알림 {unreadCount > 0 && `(${unreadCount})`}
        </h3>
        {unreadCount > 0 && (
          <button
            onClick={onMarkAllAsRead}
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            전체 읽음
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div
        ref={listRef}
        className="overflow-y-auto flex-1"
        onScroll={handleScroll}
      >
        {!notifications || notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <Clock className="w-12 h-12 mb-2" />
            <p className="text-sm">알림이 없습니다</p>
          </div>
        ) : (
          notifications.slice(0, 10).map((notification) => (
            <button
              key={notification.notificationId}
              onClick={() => handleNotificationClick(notification)}
              className={`w-full p-4 text-left hover:bg-gray-50 border-b border-gray-50 transition-colors ${!notification.isRead ? "bg-blue-50" : ""
                }`}
            >
              <div className="flex gap-3">
                <div className="flex-shrink-0 mt-0.5">
                  {getNotificationIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="font-medium text-sm text-gray-900 line-clamp-1">
                      {notification.title}
                    </p>
                    {!notification.isRead && (
                      <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-2 mb-1 break-all">
                    {notification.message}
                  </p>
                  <p className="text-xs text-gray-400">
                    {getTimeAgo(notification.createdAt)}
                  </p>
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Footer (선택사항) */}
      {notifications && notifications.length > 10 && (
        <div className="p-3 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-500">
            최근 10개 알림만 표시됩니다
          </p>
        </div>
      )}
    </div>
  );
}
