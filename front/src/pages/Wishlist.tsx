import { Heart } from "lucide-react";
import { useNavigate } from "react-router";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import FloatingChatButton from "@/components/FloatingChatButton";

const wishlistItems = [
  {
    id: "1",
    name: "캔버스 스니커즈",
    price: 92000,
    category: "신발",
    image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=400&h=400&fit=crop",
    isBidding: false,
  },
  {
    id: "2",
    name: "슬림 블랙 팬츠",
    price: 78000,
    category: "하의",
    image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=400&h=400&fit=crop",
    isBidding: false,
  },
  {
    id: "3",
    name: "니트 가디건",
    price: 42000,
    category: "상의",
    image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=400&h=400&fit=crop",
    isBidding: false,
  },
  {
    id: "4",
    name: "체크 셔츠",
    price: 35000,
    category: "상의",
    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&h=400&fit=crop",
    isBidding: false,
  },
  {
    id: "5",
    name: "오버핏 후드",
    price: 45000,
    category: "상의",
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&h=400&fit=crop",
    isBidding: true,
  },
  {
    id: "6",
    name: "레더 재킷",
    price: 185000,
    category: "상의",
    image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400&h=400&fit=crop",
    isBidding: false,
  },
];

// 카테고리별 비율
const categoryAspectRatios: Record<string, string> = {
  "모자": "aspect-[4/3]",
  "상의": "aspect-square",
  "하의": "aspect-[3/4]",
  "신발": "aspect-[4/3]",
};

export default function Wishlist() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      {/* Header */}
      <Header title="관심상품" showLogo={false} />

      {/* Main Content */}
      <div className="pt-[60px]">
        {wishlistItems.length > 0 ? (
          <div className="px-6 py-4">
            {/* Count */}
            <div className="mb-4">
              <p className="text-sm text-[#54738C]">
                총 {wishlistItems.length}개의 상품
              </p>
            </div>

            {/* Grid Layout - 2 columns */}
            <div className="grid grid-cols-2 gap-4">
              {wishlistItems.map((item) => {
                const aspectRatio = categoryAspectRatios[item.category] || "aspect-square";

                return (
                  <div
                    key={item.id}
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="cursor-pointer"
                  >
                    {/* Product Image with Heart */}
                    <div className={`bg-[#f4f7f8] rounded-2xl overflow-hidden ${aspectRatio} relative`}>
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />

                      {/* Heart Icon - Top Right */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          // 관심상품 제거 로직
                        }}
                        className="absolute top-3 right-3 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-sm hover:bg-white transition-colors"
                      >
                        <Heart className="w-4 h-4 text-[#F57F7A] fill-[#F57F7A]" />
                      </button>

                      {/* Auction Badge */}
                      {item.isBidding && (
                        <div className="absolute top-3 left-3 bg-[#F57F7A] text-white px-3 py-1.5 rounded-full text-xs font-bold">
                          경매
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="mt-2">
                      <p className="text-sm font-bold text-[#11181c] truncate">
                        {item.name}
                      </p>
                      <p className="text-base font-bold text-[#54738C] mt-0.5">
                        {item.price > 0 ? `₩${item.price.toLocaleString()}` : "제안가"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          // Empty State
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-20 h-20 bg-[#f4f7f8] rounded-full flex items-center justify-center mb-4">
              <Heart className="w-10 h-10 text-[#9fb3c0]" />
            </div>
            <p className="text-[#7691a3] text-center mb-6 text-sm">
              아직 관심상품이 없습니다
            </p>
            <button
              onClick={() => navigate("/marketplace")}
              className="px-6 py-3 bg-[#54738C] text-white rounded-xl font-medium hover:bg-[#435c70] transition-colors"
            >
              상품 둘러보기
            </button>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav currentPage="myPage" />
      <FloatingChatButton />
    </div>
  );
}
