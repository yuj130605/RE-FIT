import { Home, Sparkles, Camera, ShoppingBag, User, LogIn } from "lucide-react";
import { useNavigate, useLocation } from "react-router";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

export default function BottomNav({ currentPage }: { currentPage?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);

  // Determine current page from URL if not provided
  const getCurrentPage = () => {
    if (currentPage) return currentPage;
    const path = location.pathname;
    if (path === "/home" || path === "/") return "home";
    if (path.startsWith("/marketplace")) return "marketplace";
    if (path.startsWith("/virtual-fitting")) return "virtualFitting";
    if (path.startsWith("/my-closet") || path.startsWith("/closet")) return "closet";
    if (path.startsWith("/my-page")) return "myPage";
    if (path.startsWith("/login")) return "login";
    return "";
  };

  const activePage = getCurrentPage();

  const navItems = isAuthenticated ? [
    { id: "home", label: "홈", icon: Home, path: "/home" },
    { id: "marketplace", label: "스타일", icon: Sparkles, path: "/marketplace" },
    { id: "virtualFitting", label: "피팅", icon: Camera, path: "/virtual-fitting" },
    { id: "closet", label: "옷장", icon: ShoppingBag, path: "/my-closet" },
    { id: "myPage", label: "마이", icon: User, path: "/my-page" },
  ] : [
    { id: "home", label: "홈", icon: Home, path: "/home" },
    { id: "marketplace", label: "스타일", icon: Sparkles, path: "/marketplace" },
    { id: "login", label: "로그인", icon: LogIn, path: "/login" },
  ];

  return (
    <div className="fixed bottom-0 w-full max-w-md left-1/2 -translate-x-1/2 bg-white border-t border-gray-200 z-50">
      <div className="flex items-center justify-around py-2 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                if (isActive) {
                  // If the active tab is clicked again, refresh the page
                  window.location.reload();
                } else {
                  navigate(item.path);
                }
              }}
              className="flex flex-col items-center gap-1 py-1 px-3 min-w-0"
            >
              <Icon
                className={`w-6 h-6 ${isActive ? "text-[#54738C]" : "text-gray-400"
                  }`}
              />
              <span
                className={`text-xs ${isActive
                  ? "text-[#54738C] font-medium"
                  : "text-gray-400"
                  }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
