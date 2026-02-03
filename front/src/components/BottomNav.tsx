import { Home, Sparkles, Camera, ShoppingBag, User, LogIn, Shirt } from "lucide-react";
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
    { id: "marketplace", label: "스타일", icon: Shirt, path: "/marketplace" },
    { id: "virtualFitting", label: "가상 피팅", icon: Sparkles, path: "/virtual-fitting" },
    { id: "closet", label: "내 옷장", icon: ShoppingBag, path: "/my-closet" },
    { id: "myPage", label: "내 정보", icon: User, path: "/my-page" },
  ] : [
    { id: "home", label: "홈", icon: Home, path: "/home" },
    { id: "marketplace", label: "스타일", icon: Shirt, path: "/marketplace" },
    { id: "login", label: "로그인", icon: LogIn, path: "/login" },
  ];

  return (
    <div className="fixed bottom-0 w-full max-w-md left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      {/* Background Layer with Curve */}
      <div className="absolute bottom-0 w-full h-[64px] flex items-end drop-shadow-[0_-4px_10px_rgba(0,0,0,0.03)] filter">
        <div className="flex-1 h-full bg-white mr-[-1px] rounded-tl-none" />
        <div className="relative w-[120px] h-full bg-transparent shrink-0 z-10">
            <svg 
                className="absolute bottom-0 left-0 w-full h-full text-white fill-current block" 
                viewBox="0 0 120 64" 
                preserveAspectRatio="none"
            >
                <path d="M0.00161266 4.64022e-05C4.60764 -0.863583 -12 4.64022e-05 8 4.64022e-05C28 4.64022e-05 22.0032 42.5 60.5016 42.5C99 42.5 92 4.64022e-05 112 4.64022e-05C132 4.64022e-05 115.396 -0.863583 120.002 4.64022e-05C124.608 0.863676 131.763 41.9469 120.002 64C108.24 86.0532 11.7633 86.0532 0.00161266 64C-11.7601 41.9469 -4.60441 0.863676 0.00161266 4.64022e-05Z" />
            </svg>
        </div>
        <div className="flex-1 h-full bg-white ml-[-1px] rounded-tr-none" />
      </div>

      {/* Content Layer */}
      <div className="relative h-[64px] grid grid-cols-5 w-full pointer-events-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const isFitting = item.id === "virtualFitting";

          return (
            <button
              key={item.id}
              onClick={() => {
                // If we are on a sub-page (e.g. /closet/123) but the tab is active (Closet tab covers both),
                // clicking the tab should take us to the tab's main path (/my-closet).
                // We check if the pathname exactly matches the item's path.
                if (isActive && location.pathname !== item.path) {
                    navigate(item.path);
                } else if (isActive) {
                  window.location.reload();
                } else {
                  navigate(item.path);
                }
              }}
              className={`flex flex-col items-center justify-center gap-1 min-w-0 transition-transform active:scale-95 ${isFitting ? "relative -top-6" : ""
                }`}
            >
              <div
                className={`${isFitting
                    ? "w-14 h-14 bg-gradient-to-tr from-[#7C3AED] via-[#A855F7] to-[#D946EF] rounded-full flex items-center justify-center shadow-[0_10px_25px_rgba(168,85,247,0.5)]"
                    : ""
                  }`}
              >
                <Icon
                  className={`${isFitting
                      ? "w-6 h-6 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
                      : `w-6 h-6 ${isActive ? "text-[#54738C]" : "text-gray-400"}`
                    }`}
                />
              </div>
              <span
                className={`text-xs ${isActive ? "text-[#54738C] font-medium" : "text-gray-400"} ${isFitting ? "font-bold text-[#A855F7] drop-shadow-sm" : ""}`}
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
