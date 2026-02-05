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
  Bell,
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
  const iconProps = { className: "w-5 h-5" };
  switch (type) {
    case "PURCHASE_OFFER":
      return <div className="p-2 bg-blue-50 rounded-full text-blue-600"><ShoppingBag {...iconProps} /></div>;
    case "BID_OUTBID":
      return <div className="p-2 bg-orange-50 rounded-full text-orange-600"><Gavel {...iconProps} /></div>;
    case "AUCTION_WON":
      return <div className="p-2 bg-yellow-50 rounded-full text-yellow-600"><Trophy {...iconProps} /></div>;
    case "AVATAR_COMPLETE":
    case "FITTING_COMPLETE":
      return <div className="p-2 bg-purple-50 rounded-full text-purple-600"><Shirt {...iconProps} /></div>;
    case "TRADE_SELLER_CONFIRMED":
    case "TRADE_BUYER_CONFIRMED":
    case "TRADE_COMPLETED":
      return <div className="p-2 bg-green-50 rounded-full text-green-600"><CheckCircle {...iconProps} /></div>;
    case "TRADE_CANCELLED":
    case "PURCHASE_REQUEST_CANCELLED":
      return <div className="p-2 bg-orange-50 rounded-full text-orange-600"><XCircle {...iconProps} /></div>;
    case "PURCHASE_REQUEST_REJECTED":
      return <div className="p-2 bg-red-50 rounded-full text-red-600"><XCircle {...iconProps} /></div>;
    case "AUCTION_ENDED_SELLER":
      return <div className="p-2 bg-purple-50 rounded-full text-purple-600"><Gavel {...iconProps} /></div>;
    default:
      return <div className="p-2 bg-gray-50 rounded-full text-gray-600"><Clock {...iconProps} /></div>;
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
    <div className="fixed left-1/2 -translate-x-1/2 top-[60px] w-[calc(100%-32px)] sm:w-[360px] bg-white rounded-2xl shadow-2xl border border-gray-100 max-h-[520px] overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-4 duration-300 z-[100]">
      {/* Header */}
      <div className="p-5 border-b border-gray-50 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-gray-900 text-lg">
              알림
            </h3>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={onMarkAllAsRead}
              className="text-[13px] font-bold text-blue-600 hover:text-white hover:bg-blue-600 bg-blue-50 px-3.5 py-1.5 rounded-full transition-all active:scale-95"
            >
              모두 읽음
            </button>
          )}
        </div>
        
        {/* Filter Toggle */}
        <div className="flex p-1 bg-gray-100 rounded-full">
          <button
            onClick={() => handleFilterChange("all")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-full transition-all ${
              filter === "all"
                ? "bg-white text-blue-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            전체
          </button>
          <button
            onClick={() => handleFilterChange("unread")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-full transition-all ${
              filter === "unread"
                ? "bg-white text-blue-600 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            읽지않음
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {paginatedNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <Bell className="w-10 h-10 text-gray-200" />
            </div>
            <p className="text-gray-900 font-bold text-lg mb-2">
              {filter === "unread" 
                ? "모두 확인하셨어요!" 
                : "알림이 텅 비어있네요"}
            </p>
            <p className="text-gray-400 text-sm max-w-[200px] mx-auto">
              {filter === "unread" && notifications.length > 0 
                ? "새로운 소식이 들려오면 바로 알려드릴게요." 
                : "RE:FIT의 소중한 알림들을 여기서 확인해보세요."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50/80">
            {paginatedNotifications.map((notification, index) => (
              <div
                key={notification.notificationId}
                className={`group relative flex gap-4 p-5 transition-all duration-300 hover:bg-gray-50/50 cursor-pointer ${
                  !notification.isRead ? "bg-blue-50/30" : ""
                }`}
                style={{ animationDelay: `${index * 50}ms` }}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex-shrink-0">
                  {getNotificationIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0 pr-8">
                  <div className="flex items-center gap-2 mb-1.5">
                    {!notification.isRead && (
                      <span className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 animate-pulse" />
                    )}
                    <h4 className={`text-sm font-bold truncate ${!notification.isRead ? 'text-gray-900' : 'text-gray-600'}`}>
                      {notification.title}
                    </h4>
                  </div>
                  <p className="text-[13px] text-gray-500 leading-relaxed line-clamp-2 mb-2.5">
                    {notification.message}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider">
                      {getTimeAgo(notification.createdAt)}
                    </span>
                  </div>
                </div>
                
                {/* Delete Button - Always visible on all devices */}
                <div className="absolute right-1 top-0 bottom-0 flex items-center">
                  <button
                    onClick={(e) => handleDelete(e, notification.notificationId)}
                    className="p-4 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50/50 transition-all active:scale-95 opacity-100"
                    aria-label="삭제"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {filteredNotifications.length > 0 && totalPages > 1 && (
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <button
            onClick={handlePrevPage}
            disabled={currentPage === 0}
            className="flex items-center justify-center p-2 text-gray-600 hover:text-blue-600 disabled:opacity-30 disabled:hover:text-gray-600 transition-all active:scale-95 rounded-full"
            aria-label="이전 페이지"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex gap-2 px-2">
            {totalPages <= 7 ? (
              // Dot indicator for 5 or fewer pages
              [...Array(totalPages)].map((_, i) => (
                <div 
                  key={i} 
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                    currentPage === i ? "bg-blue-600 w-4 shadow-[0_0_8px_rgba(37,99,235,0.4)]" : "bg-gray-300"
                  }`}
                />
              ))
            ) : (
              // Text indicator for many pages
              <span className="text-sm font-bold text-gray-600">
                {currentPage + 1} / {totalPages}
              </span>
            )}
          </div>
          <button
            onClick={handleNextPage}
            disabled={currentPage === totalPages - 1}
            className="flex items-center justify-center p-2 text-gray-600 hover:text-blue-600 disabled:opacity-30 disabled:hover:text-gray-600 transition-all active:scale-95 rounded-full"
            aria-label="다음 페이지"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
}
