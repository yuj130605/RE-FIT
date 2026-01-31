import { useState, useRef, useEffect } from "react";
import { ChevronLeft, Heart, Menu, Settings, LogOut } from "lucide-react";
import { useNavigate } from "react-router";
import { useDispatch } from "react-redux";
import { logout } from "@/features/auth/authSlice";
import { logoutApi } from "@/api/auth";
import refitLogo from "@/assets/REFIT_logo.png";

interface HeaderProps {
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
}: HeaderProps) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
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

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 max-w-md mx-auto ${transparent ? 'bg-transparent' : 'bg-white border-b border-gray-100'}`}>
      <div className="flex items-center justify-between p-[16px] px-[16px] py-[12px]">
        {showLogo ? (
          // Logo aligned to left
          <div className="flex items-center justify-between w-full">
            <img src={refitLogo} alt="RE:FIT" className="h-5" />
            
            {showMenuButton && (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                >
                  <Menu className="w-6 h-6 text-gray-900" />
                </button>

                {isMenuOpen && (
                  <div className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 animate-in fade-in slide-in-from-top-2">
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
                  </div>
                )}
              </div>
            )}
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
              ) : showMenuButton ? (
                <>
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <Menu className="w-6 h-6 text-gray-900" />
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-0 top-12 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 animate-in fade-in slide-in-from-top-2">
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
                    </div>
                  )}
                </>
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