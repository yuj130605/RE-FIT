import { Home, Sparkles, Camera, ShoppingBag, User, MessageCircle } from "lucide-react";
import { useNavigate, useLocation } from "react-router";

export default function BottomNav({ currentPage }: { currentPage?: string }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Determine current page from URL if not provided
  const getCurrentPage = () => {
    if (currentPage) return currentPage;
    const path = location.pathname;
    if (path === "/home" || path === "/") return "home";
    if (path.startsWith("/marketplace")) return "marketplace";
    if (path.startsWith("/virtual-fitting") || path.startsWith("/fitting")) return "virtualFitting";
    if (path.startsWith("/my-closet") || path.startsWith("/closet")) return "closet";
    if (path.startsWith("/my-page")) return "myPage";
    return "";
  };

  const activePage = getCurrentPage();

  const navItems = [
    { id: "home", label: "홈", icon: Home, path: "/home" },
    { id: "marketplace", label: "스타일", icon: Sparkles, path: "/marketplace" },
    { id: "virtualFitting", label: "피팅", icon: Camera, path: "/virtual-fitting" },
    { id: "closet", label: "옷장", icon: ShoppingBag, path: "/my-closet" },
    { id: "myPage", label: "마이", icon: User, path: "/my-page" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 max-w-md mx-auto">
      <div className="flex items-center justify-around py-2 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.path)}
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
