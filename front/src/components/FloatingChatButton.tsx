import { MessageCircle } from "lucide-react";
import { useNavigate } from "react-router";

interface FloatingChatButtonProps {
  unreadCount?: number;
}

export default function FloatingChatButton({
  unreadCount = 0,
}: FloatingChatButtonProps) {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate("/chat")}
      className="fixed bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full flex items-center justify-center shadow-lg hover:bg-[#435c70] transition-colors z-40 max-w-md"
    >
      <MessageCircle className="w-6 h-6 text-white" />
      {unreadCount > 0 && (
        <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#F57F7A] rounded-full flex items-center justify-center">
          <span className="text-xs text-white font-bold">{unreadCount}</span>
        </div>
      )}
    </button>
  );
}