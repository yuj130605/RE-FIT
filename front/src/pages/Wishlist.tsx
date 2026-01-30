import { useState, useEffect } from "react";
import { Heart } from "lucide-react";
import { useNavigate } from "react-router";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import FloatingChatButton from "@/components/FloatingChatButton";
import { getWishlistApi, removeWishlistApi } from "@/api/wishlist";
import { getCategoriesApi } from "@/api/metadata";
import type { WishlistItemResponse } from "@/types/wishlist";
import type { CategoryResponse } from "@/types/metadata";

// 카테고리별 비율
const categoryAspectRatios: Record<string, string> = {
  "HAT": "aspect-[4/3]",
  "TOP": "aspect-square",
  "BOTTOM": "aspect-[3/4]",
  "SHOES": "aspect-[4/3]",
  "OUTER": "aspect-[3/4]",
  "ONE_PIECE": "aspect-[3/4]",
  "모자": "aspect-[4/3]",
  "상의": "aspect-square",
  "하의": "aspect-[3/4]",
  "신발": "aspect-[4/3]",
};

export default function Wishlist() {
  const navigate = useNavigate();
  const [wishlistItems, setWishlistItems] = useState<WishlistItemResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [wishlistRes, categoriesRes] = await Promise.all([
        getWishlistApi({ page: 1, size: 20 }),
        getCategoriesApi(),
      ]);
      const wishlistContent = wishlistRes?.content ?? [];
      setWishlistItems(Array.isArray(wishlistContent) ? wishlistContent : []);
      setCategories(categoriesRes ?? []);
      console.log("Fetched categories:", categoriesRes);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveWishlist = async (e: React.MouseEvent, clothesId: number) => {
    e.stopPropagation();
    if (!window.confirm("관심상품에서 삭제하시겠습니까?")) return;

    try {
      await removeWishlistApi(clothesId);
      // 목록에서 제거
      setWishlistItems((prev) => prev.filter((item) => item.clothesId !== clothesId));
    } catch (error) {
      console.error("Failed to remove wishlist item:", error);
      alert("삭제에 실패했습니다.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white max-w-md mx-auto pb-20 flex justify-center items-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#54738C]" />
      </div>
    );
  }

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
                const aspectRatio = categoryAspectRatios[item.type] || "aspect-square";

                return (
                  <div
                    key={item.clothesId}
                    onClick={() => navigate(`/product/${item.clothesId}`)}
                    className="cursor-pointer"
                  >
                    {/* Product Image with Heart */}
                    <div className={`bg-[#f4f7f8] rounded-2xl overflow-hidden ${aspectRatio} relative`}>
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />

                      {/* Heart Icon - Top Right */}
                      <button
                        onClick={(e) => handleRemoveWishlist(e, item.clothesId)}
                        className="absolute top-3 right-3 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-sm hover:bg-white transition-colors"
                      >
                        <Heart className="w-4 h-4 text-[#F57F7A] fill-[#F57F7A]" />
                      </button>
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
