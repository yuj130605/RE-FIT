import { useState, useRef, useEffect } from "react";
import { ChevronLeft, Heart, Menu, Settings, LogOut, LogIn, TrendingUp, Inbox, ShoppingCart, Bell } from "lucide-react";
import { useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "@/features/auth/authSlice";
import { logoutApi } from "@/api/auth";
import { getNotificationsApi, getAllNotificationsApi, getUnreadCountApi, markAllNotificationsAsReadApi } from "@/api/notification";
import type { Notification as NotificationData } from "@/api/notification";
import { useNotificationWebSocket } from "@/hooks/useNotificationWebSocket";
import NotificationDropdown from "@/components/NotificationDropdown";
import refitLogo from "@/assets/REFIT_logo.png";
import type { RootState, AppDispatch } from "@/store";

export interface HeaderProps {
  title?: string;
  onBack?: () => void;
  onHeart?: () => void;
  onSave?: () => void | Promise<void>;
  isLoading?: boolean;
  showBackButton?: boolean;
  showHeartButton?: boolean;
  isHeartFilled?: boolean;
  transparent?: boolean;
  showLogo?: boolean;
  showMenuButton?: boolean;
  disableMenu?: boolean;
}

export default function Header({
  title,
  onBack,
  onHeart,
  onSave,
  isLoading = false,
  showBackButton = false,
  showHeartButton = false,
  isHeartFilled = false,
  transparent = false,
  showLogo = false,
  showMenuButton = true,
  disableMenu = false,
}: HeaderProps) {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { isAuthenticated, userId } = useSelector((state: RootState) => state.auth);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  // WebSocket 알림 (로그인한 경우에만)
  const { notifications: liveNotifications, unreadCount: liveUnreadCount, setUnreadCount } = useNotificationWebSocket(
    isAuthenticated && userId ? userId : null
  );

  const [allNotifications, setAllNotifications] = useState<NotificationData[]>([]);
  const [unreadCount, setUnreadCountState] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // 초기 알림 로드
  useEffect(() => {
    if (isAuthenticated) {
      const fetchInitialData = async () => {
        try {
          console.log("[Header] Fetching initial notifications...");
          const [notifData, count] = await Promise.all([
            getAllNotificationsApi(1, 50),
            getUnreadCountApi()
          ]);
          console.log("[Header] Fetched notifications:", notifData);
          console.log("[Header] Fetched unread count:", count);
          setAllNotifications(notifData.items);
          setUnreadCountState(count);
          setUnreadCount(count);
          setCurrentPage(1);
          setHasMore(notifData.currentPage < notifData.totalPages);
        } catch (error) {
          console.error("Failed to fetch notifications:", error);
        }
      };
      fetchInitialData();
    }
  }, [isAuthenticated, setUnreadCount]);

  // Live 알림 업데이트
  useEffect(() => {
    if (!liveNotifications || liveNotifications.length === 0) return;

    console.log("[Header] Live notifications update:", liveNotifications);
    setAllNotifications(prev => {
      const newNotifs = liveNotifications.filter(
        n => !prev.some(p => p.notificationId === n.notificationId)
      );
      console.log("[Header] New notifications to add:", newNotifs);
      return [...newNotifs, ...prev];
    });
    setUnreadCountState(liveUnreadCount);
  }, [liveNotifications, liveUnreadCount]);

  // Debug: Log allNotifications whenever it changes
  useEffect(() => {
    console.log("[Header] allNotifications updated:", allNotifications);
  }, [allNotifications]);

  // Close menu and notification when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsReadApi();
      setAllNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCountState(0);
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  const handleMarkAsRead = (notificationId: number) => {
    setAllNotifications(prev =>
      prev.map(n =>
        n.notificationId === notificationId ? { ...n, isRead: true } : n
      )
    );
    setUnreadCountState(prev => Math.max(0, prev - 1));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const handleDelete = (notificationId: number) => {
    setAllNotifications(prev => prev.filter(n => n.notificationId !== notificationId));
    // If deleted notification was unread, decrease count
    const deletedNotification = allNotifications.find(n => n.notificationId === notificationId);
    if (deletedNotification && !deletedNotification.isRead) {
      setUnreadCountState(prev => Math.max(0, prev - 1));
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  };

  // 다음 페이지 로드
  const loadMoreNotifications = async () => {
    if (isLoadingMore || !hasMore) return;

    setIsLoadingMore(true);
    try {
      const nextPage = currentPage + 1;
      console.log(`[Header] Loading more notifications - page: ${nextPage}`);
      const notifData = await getAllNotificationsApi(nextPage, 50);

      setAllNotifications((prev) => [...prev, ...notifData.items]);
      setCurrentPage(nextPage);
      setHasMore(notifData.currentPage < notifData.totalPages);
    } catch (error) {
      console.error("Failed to load more notifications:", error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      if (window.history.state && window.history.state.idx > 0) {
        navigate(-1);
      } else {
        navigate("/home", { replace: true });
      }
    }
  };

  const handleLogout = async () => {
    if (confirm("로그아웃 하시겠습니까?")) {
      try {
        await logoutApi();
      } catch (error) {
        console.error("Logout failed:", error);
      } finally {
        localStorage.removeItem("accessToken");
        dispatch(logout());
        navigate("/login");
      }
    }
    setIsMenuOpen(false);
  };

  const handleLogin = () => {
    navigate("/login");
    setIsMenuOpen(false);
  }

  const renderMenuContent = () => {
    if (!isAuthenticated) {
      return (
        <button
          onClick={handleLogin}
          className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
        >
          <LogIn className="w-4 h-4" />
          로그인
        </button>
      );
    }

    return (
      <>
        <button
          onClick={() => {
            navigate("/purchase-requests");
            setIsMenuOpen(false);
          }}
          className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
        >
          <Inbox className="w-4 h-4" />
          구매요청 목록
        </button>

        <button
          onClick={() => {
            navigate("/wishlist");
            setIsMenuOpen(false);
          }}
          className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
        >
          <Heart className="w-4 h-4" />
          관심상품
        </button>

        <button
          onClick={() => {
            navigate("/purchase-bids");
            setIsMenuOpen(false);
          }}
          className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
        >
          <ShoppingCart className="w-4 h-4" />
          구매 내역
        </button>

        <button
          onClick={() => {
            navigate("/sales-history");
            setIsMenuOpen(false);
          }}
          className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
        >
          <TrendingUp className="w-4 h-4" />
          판매 내역
        </button>

        <button
          onClick={() => {
            navigate("/settings");
            setIsMenuOpen(false);
          }}
          className="w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
        >
          <Settings className="w-4 h-4" />
          설정
        </button>

        <button
          onClick={handleLogout}
          className="w-full px-4 py-3 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          로그아웃
        </button>
      </>
    );
  };

  return (
    <header className={`fixed top-0 w-full max-w-md left-1/2 -translate-x-1/2 z-50 ${transparent ? 'bg-transparent' : 'bg-white border-b border-gray-100'}`}>
      <div className="flex items-center justify-between p-[16px] px-[16px] py-[12px]">
        {showLogo ? (
          // Logo aligned to left
          <div className="flex items-center justify-between w-full">
            <img
              src={refitLogo}
              alt="RE:FIT"
              className="h-5 cursor-pointer"
              onClick={() => navigate('/')}
            />

            <div className="flex items-center gap-2">
              {/* Notification Bell */}
              {isAuthenticated && showMenuButton && !disableMenu && (
                <div className="relative" ref={notificationRef}>
                  <button
                    onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors relative"
                    aria-label="알림"
                  >
                    <Bell className="w-6 h-6 text-gray-900" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                    )}
                  </button>

                  {isNotificationOpen && (
                    <NotificationDropdown
                      notifications={allNotifications}
                      unreadCount={unreadCount}
                      onMarkAllAsRead={handleMarkAllAsRead}
                      onMarkAsRead={handleMarkAsRead}
                      onClose={() => setIsNotificationOpen(false)}
                      onDelete={handleDelete}
                    />
                  )}
                </div>
              )}

              {/* Menu Button */}
              {showMenuButton && !disableMenu && (
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <Menu className="w-6 h-6 text-gray-900" />
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 animate-in fade-in slide-in-from-top-2">
                      {renderMenuContent()}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Left Button */}
            <div className="w-10 h-10 flex items-center justify-center">
              {showBackButton ? (
                <button
                  onClick={handleBack}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                  aria-label="뒤로가기"
                >
                  <ChevronLeft className="w-7 h-7 text-gray-900" />
                </button>
              ) : (
                null
              )}
            </div>

            {/* Center Title */}
            <h1 className={`text-base font-semibold ${transparent ? 'text-white' : 'text-gray-900'}`}>
              {title}
            </h1>

            {/* Right Button */}
            <div className="min-w-10 h-10 flex items-center justify-center relative" ref={menuRef}>
              {onSave ? (
                <button
                  onClick={onSave}
                  disabled={isLoading}
                  className="text-sm font-semibold text-[#54738C] hover:bg-gray-100 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                >
                  {isLoading ? "저장 중..." : "저장"}
                </button>
              ) : showHeartButton && onHeart ? (
                <button
                  onClick={onHeart}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                  aria-label="좋아요"
                >
                  <Heart
                    className={`w-6 h-6 ${isHeartFilled
                      ? "fill-red-500 text-red-500"
                      : "text-gray-900"
                      }`}
                  />
                </button>
              ) : (showMenuButton && !disableMenu) ? (
                <div className="flex items-center gap-2">
                  {/* Notification Bell */}
                  {isAuthenticated && (
                    <div className="relative" ref={notificationRef}>
                      <button
                        onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                        className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors relative"
                        aria-label="알림"
                      >
                        <Bell className="w-6 h-6 text-gray-900" />
                        {unreadCount > 0 && (
                          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                        )}
                      </button>

                      {isNotificationOpen && (
                        <NotificationDropdown
                          notifications={allNotifications}
                          unreadCount={unreadCount}
                          onMarkAllAsRead={handleMarkAllAsRead}
                          onMarkAsRead={handleMarkAsRead}
                          onClose={() => setIsNotificationOpen(false)}
                          onDelete={handleDelete}
                        />
                      )}
                    </div>
                  )}

                  {/* Menu Button */}
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <Menu className="w-6 h-6 text-gray-900" />
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 animate-in fade-in slide-in-from-top-2">
                      {renderMenuContent()}
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-10 h-10" />
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
}