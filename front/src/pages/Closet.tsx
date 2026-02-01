import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { Plus, MessageCircle } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getMyClothesApi } from "@/api/clothes";
import type { MyClothes } from "@/types/clothes";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

export default function Closet() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<MyClothes.Item[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>("전체");
  const [searchQuery, setSearchQuery] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  // Redux에서 userId 가져오기
  const userId = useSelector((state: RootState) => state.auth.userId);

  // Categories are derived from fetched items. Client-side filtering by majorCategory string.
  const [categories, setCategories] = useState<string[]>(["전체"]);

  useEffect(() => {
    // userId가 있을 때만 요청
    if (userId) {
      fetchMyClothes();
    }
  }, [filterCategory, userId]);

  const fetchMyClothes = async () => {
    if (!userId) return;

    setIsLoading(true);
    try {
      // fetch user's clothes (paginated). request larger size to get many items for closet view
      const res = await getMyClothesApi(userId, { page: 0, size: 100 });
      const items = res.items ?? [];

      // derive categories from items
      const majors = Array.from(new Set(items.map((it) => it.category?.majorCategory || it.category?.subCategory).filter(Boolean))) as string[];
      setCategories(["전체", ...majors]);

      // client-side filter by major/sub category string
      const filtered = filterCategory === "전체" ? items : items.filter((it) => (it.category?.majorCategory || it.category?.subCategory) === filterCategory);
      setProducts(filtered);
    } catch (error) {
      console.error("Failed to fetch clothes:", error);
      // fallback: empty list
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };


  const filteredProducts = products.filter((p) => (p.productName ?? "").toLowerCase().includes(searchQuery.toLowerCase()));

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    const slider = e.currentTarget;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - slider.offsetLeft;
    scrollLeftRef.current = slider.scrollLeft;
    slider.style.cursor = 'grabbing';
    slider.style.userSelect = 'none';
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!isDraggingRef.current) return;
    e.preventDefault();
    const slider = e.currentTarget;
    const x = e.pageX - slider.offsetLeft;
    const walk = (x - startXRef.current) * 2; // 스크롤 속도
    slider.scrollLeft = scrollLeftRef.current - walk;
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    isDraggingRef.current = false;
    e.currentTarget.style.cursor = 'grab';
    e.currentTarget.style.removeProperty('user-select');
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    isDraggingRef.current = false;
    e.currentTarget.style.cursor = 'grab';
    e.currentTarget.style.removeProperty('user-select');
  };

  const handleCategoryClick = (category: string, e: React.MouseEvent) => {
    // 드래그 중이 아닐 때만 카테고리 변경
    if (!isDraggingRef.current) {
      setFilterCategory(category);

      // 선택한 카테고리를 중앙으로 스크롤 (Tabs Container)
      const container = scrollContainerRef.current;
      const button = e.currentTarget as HTMLElement;
      if (container && button) {
        const containerWidth = container.offsetWidth;
        const buttonLeft = button.offsetLeft;
        const buttonWidth = button.offsetWidth;
        // Adjust for container scroll position relative to parent? 
        // offsetLeft is relative to offsetParent. 
        // For horizontal scroll centering:
        const scrollPosition = buttonLeft - (containerWidth / 2) + (buttonWidth / 2);

        container.scrollTo({
          left: scrollPosition,
          behavior: 'smooth'
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      {/* Header */}
      <Header title="RE:FIT" showLogo={true} />

      {/* Main Content */}
      <div className="pt-[60px]">
        {/* Category Tabs */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
          <div
            ref={scrollContainerRef}
            className="flex-1 flex gap-2 overflow-x-auto scrollbar-hide"
          >
            {categories.map((category) => (
              <button
                key={category}
                onClick={(e) => handleCategoryClick(category, e)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${filterCategory === category
                  ? "bg-[#54738C] text-white"
                  : "bg-gray-100 text-gray-700"
                  }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Add Button */}
          <button
            onClick={() => navigate("/add-clothes")}
            className="flex-shrink-0 h-10 px-4 bg-[#54738C] rounded-lg flex items-center justify-center gap-2 text-white hover:bg-[#54738C]/90 transition-colors"
          >
            <Plus size={20} />
            <span className="text-sm font-medium">옷 추가</span>
          </button>
        </div>

        {/* Products Grid */}
        <div className="px-4 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-[#54738C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-gray-500">옷장을 불러오는 중...</p>
              </div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-20 h-20 bg-[#F4F7F8] rounded-full flex items-center justify-center mb-4">
                <Plus className="w-10 h-10 text-gray-400" />
              </div>
              <p className="text-gray-500 text-sm mb-6">등록된 옷이 없습니다</p>
              <button
                onClick={() => navigate("/add-clothes")}
                className="px-6 py-3 bg-[#54738C] text-white rounded-lg text-sm font-medium hover:bg-[#54738C]/90 transition-colors"
              >
                첫 옷 등록하기
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Category Sections */}
              {categories.filter((cat) => cat !== "전체").map((category) => {
                const categoryProducts = filterCategory === "전체"
                  ? filteredProducts.filter((p) => (p.category?.majorCategory || p.category?.subCategory) === category)
                  : filterCategory === category
                    ? filteredProducts
                    : [];

                if (categoryProducts.length === 0) return null;

                return (
                  <div key={category} className="relative group mb-6">
                    {/* Category Header */}
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[15px] font-semibold text-[#11181c]">{category}</h3>
                      <span className="text-xs text-gray-500">{categoryProducts.length}개</span>
                    </div>

                    {/* Horizontal Scroll Container */}
                    <div
                      className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide cursor-grab"
                      onMouseDown={handleMouseDown}
                      onMouseMove={handleMouseMove}
                      onMouseUp={handleMouseUp}
                      onMouseLeave={handleMouseLeave}
                    >
                      {categoryProducts.map((product) => (
                        <div
                          key={product.clothesId}
                          onClick={() => navigate(`/product/${product.clothesId}`)}
                          className="flex-shrink-0 w-[120px] h-[120px] bg-[#F4F7F8] rounded-xl overflow-hidden cursor-pointer"
                        >
                          <img
                            src={product.imageUrl}
                            alt={product.productName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Floating Chat Button */}
        <button
          onClick={() => navigate("/chat")}
          className="fixed bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full shadow-lg flex items-center justify-center hover:bg-[#54738C]/90 transition-colors z-50"
        >
          <MessageCircle className="w-6 h-6 text-white" />
        </button>

        {/* Bottom Navigation */}
        <BottomNav currentPage="closet" />
      </div>
    </div>
  );
}