import { ChevronLeft, Heart } from "lucide-react";
import { useNavigate } from "react-router";
import refitLogo from "@/assets/REFIT_logo.png";

interface HeaderProps {
  title: string;
  onBack?: () => void;
  onHeart?: () => void;
  onSave?: () => void | Promise<void>;
  isLoading?: boolean;
  showBackButton?: boolean;
  showHeartButton?: boolean;
  isHeartFilled?: boolean;
  transparent?: boolean;
  showLogo?: boolean;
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
}: HeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 max-w-md mx-auto ${transparent ? 'bg-transparent' : 'bg-white border-b border-gray-100'}`}>
      <div className="flex items-center justify-between p-[16px] px-[16px] py-[12px]">
        {showLogo ? (
          // Logo aligned to left
          <>
            <img src={refitLogo} alt="RE:FIT" className="h-5" />
            <div className="w-10 h-10" />
          </>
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
            <div className="min-w-10 h-10 flex items-center justify-center">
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