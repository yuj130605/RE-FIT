import { useNavigate } from "react-router";
import { useState } from "react";
import {
  ShoppingBag,
  Gavel,
  Trophy,
  Shirt,
  CheckCircle,
  Clock,
  XCircle,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Notification } from "@/api/notification";
import { markNotificationAsReadApi, deleteNotificationApi } from "@/api/notification";

interface NotificationDropdownProps {
  notifications: Notification[];
  unreadCount: number;
  onMarkAllAsRead: () => void;
  onClose: () => void;
  onMarkAsRead: (id: number) => void;
  onDelete: (id: number) => void;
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
    case "TRADE_CANCELLED":
      return <XCircle className="w-5 h-5 text-red-500" />;
    case "PURCHASE_REQUEST_CANCELLED":
      return <XCircle className="w-5 h-5 text-orange-500" />;
    case "PURCHASE_REQUEST_REJECTED":
      return <XCircle className="w-5 h-5 text-red-400" />;
    case "AUCTION_ENDED_SELLER":
      return <Gavel className="w-5 h-5 text-purple-500" />;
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
  onDelete,
}: NotificationDropdownProps) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [currentPage, setCurrentPage] = useState(0);
  const ITEMS_PER_PAGE = 5;

  // Filter notifications
  const filteredNotifications = filter === "unread"
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  // Pagination
  const totalPages = Math.ceil(filteredNotifications.length / ITEMS_PER_PAGE);
  const startIndex = currentPage * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedNotifications = filteredNotifications.slice(startIndex, endIndex);

  // Reset to first page when filter changes
  const handleFilterChange = (newFilter: "all" | "unread") => {
    setFilter(newFilter);
    setCurrentPage(0);
  };

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(0, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));
  };

  const handleDelete = async (e: React.MouseEvent, notificationId: number) => {
    e.stopPropagation();

    // 1. UI 먼저 삭제 (Optimistic Update)
    onDelete(notificationId);

    // 2. 페이지네이션 보정
    const newFilteredLength = filteredNotifications.length - 1;
    const newTotalPages = Math.ceil(newFilteredLength / ITEMS_PER_PAGE);
    if (currentPage >= newTotalPages && currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }

    try {
      // 3. 백엔드 요청 (비동기)
      await deleteNotificationApi(notificationId);
    } catch (error) {
      console.error("Failed to delete notification:", error);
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
      case "TRADE_CANCELLED":
      case "PURCHASE_REQUEST_CANCELLED":
      case "PURCHASE_REQUEST_REJECTED":
      case "AUCTION_ENDED_SELLER":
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
    <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-lg border border-gray-100 max-h-[500px] overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2">
      {/* Header */}
      <div className="p-4 border-b border-gray-100 space-y-3">
        <div className="flex items-center justify-between">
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
        
        {/* Filter Toggle */}
        <div className="flex gap-2">
          <button
            onClick={() => handleFilterChange("all")}
            className={`flex-1 px-3 py-1.5 text-sm rounded-lg transition-colors ${
              filter === "all"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            전체
          </button>
          <button
            onClick={() => handleFilterChange("unread")}
            className={`flex-1 px-3 py-1.5 text-sm rounded-lg transition-colors ${
              filter === "unread"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            읽지않음
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto">
        {paginatedNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-400">
            <Clock className="w-12 h-12 mb-2" />
            <p className="text-sm">
              {filter === "unread" 
                ? "읽지 않은 알림이 없습니다" 
                : "알림이 없습니다"}
            </p>
            {filter === "unread" && filteredNotifications.length === 0 && notifications.length > 0 && (
              <p className="text-xs mt-2">
                (전체 {notifications.length}개 알림이 모두 읽음 상태입니다)
              </p>
            )}
          </div>
        ) : (
          paginatedNotifications.map((notification) => (
            <button
              key={notification.notificationId}
              onClick={() => handleNotificationClick(notification)}
              className={`w-full p-4 text-left hover:bg-gray-50 border-b border-gray-50 transition-colors ${
                !notification.isRead ? "bg-blue-50" : ""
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
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!notification.isRead && (
                        <div className="w-2 h-2 bg-blue-600 rounded-full" />
                      )}
                      <button
                        onClick={(e) => handleDelete(e, notification.notificationId)}
                        className="p-1 hover:bg-gray-200 rounded transition-colors"
                        title="삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-gray-400 hover:text-red-500" />
                      </button>
                    </div>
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

      {/* Pagination Footer */}
      {filteredNotifications.length > 0 && totalPages > 1 && (
        <div className="p-3 border-t border-gray-100 flex items-center justify-center gap-4">
          <button
            onClick={handlePrevPage}
            disabled={currentPage === 0}
            className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm text-gray-600">
            {currentPage + 1} / {totalPages}
          </span>
          <button
            onClick={handleNextPage}
            disabled={currentPage === totalPages - 1}
            className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}
