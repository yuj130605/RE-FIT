import React from "react";
import { Home, Sparkles, ShoppingBag, User, LogIn, Shirt } from "lucide-react";
import { useNavigate, useLocation } from "react-router";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

const FITTING_ANIM_KEY = "fitting_animate";

export default function BottomNav({ currentPage }: { currentPage?: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const iconRef = React.useRef<SVGSVGElement>(null);
  const shimmerRef = React.useRef<HTMLDivElement>(null);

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

  const playAnimation = React.useCallback(() => {
    requestAnimationFrame(() => {
      // Animate icon rotation
      if (iconRef.current) {
        iconRef.current.style.transition = 'none';
        iconRef.current.style.transform = 'rotate(0deg)';
        iconRef.current.getBoundingClientRect();
        iconRef.current.style.transition = 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
        iconRef.current.style.transform = 'rotate(360deg)';
      }
      
      // Animate shimmer
      if (shimmerRef.current) {
        shimmerRef.current.style.transition = 'none';
        shimmerRef.current.style.transform = 'translateX(-150%) skewX(-15deg)';
        shimmerRef.current.getBoundingClientRect();
        shimmerRef.current.style.transition =
  'transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)';
        shimmerRef.current.style.transform = 'translateX(150%) skewX(-15deg)';
      }
    });
  }, []);

  // Check on mount and when pathname changes if we should animate
  React.useEffect(() => {
    const shouldAnimate = sessionStorage.getItem(FITTING_ANIM_KEY);
    const isOnFitting = location.pathname.startsWith("/virtual-fitting");
    
    if (shouldAnimate && isOnFitting) {
      sessionStorage.removeItem(FITTING_ANIM_KEY);
      // Small delay to ensure DOM is ready
      setTimeout(playAnimation, 100);
    }
  }, [location.pathname, playAnimation]);

  return (
    <div className="fixed bottom-0 w-full max-w-md left-1/2 -translate-x-1/2 z-50 pointer-events-none">
      {/* Background Layer */}
      {navItems.length === 5 ? (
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
      ) : (
        <div className="absolute bottom-0 w-full h-[64px] bg-white drop-shadow-[0_-4px_10px_rgba(0,0,0,0.03)]" />
      )}

      {/* Content Layer */}
      <div className={`relative h-[64px] grid ${navItems.length === 5 ? "grid-cols-5" : "grid-cols-3"} w-full pointer-events-auto`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          const isFitting = item.id === "virtualFitting";

          return (
            <button
              key={item.id}
              onClick={() => {
                if (isFitting) {
                  if (isActive) {
                    // Already on virtual-fitting, just play animation
                    playAnimation();
                    if (location.pathname !== item.path) {
                      navigate(item.path);
                    }
                  } else {
                    // Coming from another page - set flag and navigate
                    sessionStorage.setItem(FITTING_ANIM_KEY, "true");
                    navigate(item.path);
                  }
                  return;
                }
                
                // Other buttons - navigate normally
                if (isActive && location.pathname !== item.path) {
                    navigate(item.path);
                } else if (isActive) {
                  window.location.reload();
                } else {
                  navigate(item.path);
                }
              }}
              className={`group flex flex-col items-center justify-center gap-1 min-w-0 transition-all active:scale-95 ${isFitting ? "relative -top-6" : ""
                }`}
            >
              <div
                className={`${isFitting
                    ? "relative overflow-hidden w-14 h-14 bg-gradient-to-tr from-[#7C3AED] via-[#A855F7] to-[#D946EF] rounded-full flex items-center justify-center shadow-[0_6px_16px_rgba(168,85,247,0.35)] transition-all duration-300 group-hover:shadow-[0_0_20px_rgba(168,85,247,0.45)] group-hover:scale-110"
                    : "transition-transform duration-200 group-hover:scale-105"
                  }`}
              >
                {isFitting && (
                  <div 
                    ref={shimmerRef}
                    className="absolute top-0 bottom-0 left-1/4 right-1/4 
           bg-gradient-to-r from-transparent via-white/15 to-transparent z-10"

                    style={{ transform: 'translateX(-80%) skewX(-12deg)' }}
                  />
                )}
                {isFitting ? (
                  <Sparkles
                    ref={iconRef}
                    className="w-6 h-6 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)]"
                  />
                ) : (
                  <Icon
                    className={`w-6 h-6 transition-colors duration-200 ${isActive ? "text-[#54738C]" : "text-gray-400 group-hover:text-[#54738C]"}`}
                  />
                )}
              </div>
              <span
                className={`text-xs transition-colors duration-200 ${isActive ? "text-[#54738C] font-medium" : "text-gray-400 group-hover:text-[#54738C]"} ${isFitting ? "translate-y-2" : ""}`}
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
