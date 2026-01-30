import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { Plus, MessageCircle } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getProducts } from "@/api/productApi";
import type { Product } from "@/data/mockProducts";

export default function Closet() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>("전체");
  const [searchQuery, setSearchQuery] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  // TODO: 실제 userId를 가져와야 함
  const currentUserId = 1;

  const categories = ["전체", "아우터", "상의", "하의", "신발", "악세서리"];

  useEffect(() => {
    fetchMyProducts();
  }, [filterCategory]);

  const fetchMyProducts = async () => {
    setIsLoading(true);
    try {
      const allProducts = await getProducts({});

      // 내가 등록한 상품만 필터링 (userId로 필터링)
      let myProducts = allProducts.filter(p => p.userId === currentUserId);

      // 카테고리 필터링
      if (filterCategory !== "전체") {
        myProducts = myProducts.filter(p => p.majorCategory === filterCategory);
      }

      setProducts(myProducts);
    } catch (error) {
      // API 미연결 시 mock 데이터
      const mockProducts: Product[] = [
        {
          id: "1",
          productName: "나이키 에어포스 1",
          price: 120000,
          thumnail: "https://images.unsplash.com/photo-1549298916-b41d501d3772",
          majorCategory: "신발",
          subCategory: "스니커즈",
          size: "270",
          description: "새상품 나이키 에어포스",
          userId: 1,
          createdAt: "2024-01-20T10:00:00",
          wishlistCount: 5,
          is_bidding: 0,
          images: ["https://images.unsplash.com/photo-1549298916-b41d501d3772"],
          styles: ["캐주얼"],
          purchasedAt: "2024-01-20T10:00:00",
          purchasePrice: 120000,
          is_private: 0,
          currentBid: 0,
          minimumBid: 0,
          bidCount: 0,
          auctionEndAt: "",
        },
        {
          id: "2",
          productName: "유니클로 오버사이즈 티셔츠",
          price: 15000,
          thumnail: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab",
          majorCategory: "상의",
          subCategory: "티셔츠",
          size: "L",
          description: "깨끗한 상태입니다",
          userId: 1,
          createdAt: "2024-01-18T10:00:00",
          wishlistCount: 3,
          is_bidding: 0,
          images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab"],
          styles: ["베이직"],
          purchasedAt: "2024-01-18T10:00:00",
          purchasePrice: 15000,
          is_private: 0,
          currentBid: 0,
          minimumBid: 0,
          bidCount: 0,
          auctionEndAt: "",
        },
        {
          id: "3",
          productName: "리바이스 501 청바지",
          price: 45000,
          thumnail: "https://images.unsplash.com/photo-1542272604-787c3835535d",
          majorCategory: "하의",
          subCategory: "팬츠",
          size: "32",
          description: "약간의 사용감 있습니다",
          userId: 1,
          createdAt: "2024-01-15T10:00:00",
          wishlistCount: 8,
          is_bidding: 0,
          images: ["https://images.unsplash.com/photo-1542272604-787c3835535d"],
          styles: ["빈티지"],
          purchasedAt: "2024-01-15T10:00:00",
          purchasePrice: 45000,
          is_private: 0,
          currentBid: 0,
          minimumBid: 0,
          bidCount: 0,
          auctionEndAt: "",
        },
        {
          id: "4",
          productName: "캐시미어 코트",
          price: 450000,
          thumnail: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=400&h=400&fit=crop",
          majorCategory: "아우터",
          subCategory: "코트",
          size: "M",
          description: "클래식한 캐시미어 코트",
          userId: 1,
          createdAt: "2024-11-15T10:00:00",
          wishlistCount: 12,
          is_bidding: 0,
          images: ["https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=400&h=400&fit=crop"],
          styles: ["클래식"],
          purchasedAt: "2024-11-15T10:00:00",
          purchasePrice: 450000,
          is_private: 0,
          currentBid: 0,
          minimumBid: 0,
          bidCount: 0,
          auctionEndAt: "",
        },
        {
          id: "5",
          productName: "레더 로퍼",
          price: 230000,
          thumnail: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=400&h=400&fit=crop",
          majorCategory: "신발",
          subCategory: "로퍼",
          size: "260",
          description: "약간의 사용감 있는 명품 로퍼",
          userId: 1,
          createdAt: "2024-09-05T10:00:00",
          wishlistCount: 15,
          is_bidding: 0,
          images: ["https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=400&h=400&fit=crop"],
          styles: ["엘레강스"],
          purchasedAt: "2024-09-05T10:00:00",
          purchasePrice: 230000,
          is_private: 0,
          currentBid: 0,
          minimumBid: 0,
          bidCount: 0,
          auctionEndAt: "",
        },
      ];

      let filtered = mockProducts;
      if (filterCategory !== "전체") {
        filtered = mockProducts.filter(p => p.majorCategory === filterCategory);
      }

      setProducts(filtered);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProducts = products.filter(p =>
    p.productName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    const currentRef = scrollContainerRef.current;
    if (currentRef) {
      isDraggingRef.current = true;
      startXRef.current = e.pageX - currentRef.offsetLeft;
      scrollLeftRef.current = currentRef.scrollLeft;
      currentRef.style.cursor = 'grabbing';
      currentRef.style.userSelect = 'none';
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!isDraggingRef.current) return;
    const currentRef = scrollContainerRef.current;
    if (currentRef) {
      e.preventDefault();
      const x = e.pageX - currentRef.offsetLeft;
      const walk = (x - startXRef.current) * 2; // 스크롤 속도
      currentRef.scrollLeft = scrollLeftRef.current - walk;
    }
  };

  const handleMouseUp = () => {
    const currentRef = scrollContainerRef.current;
    if (currentRef) {
      isDraggingRef.current = false;
      currentRef.style.cursor = 'grab';
      currentRef.style.userSelect = 'auto';
    }
  };

  const handleMouseLeave = () => {
    const currentRef = scrollContainerRef.current;
    if (currentRef) {
      isDraggingRef.current = false;
      currentRef.style.cursor = 'grab';
      currentRef.style.userSelect = 'auto';
    }
  };

  const handleCategoryClick = (category: string, e: React.MouseEvent) => {
    // 드래그 중이 아닐 때만 카테고리 변경
    if (!isDraggingRef.current) {
      setFilterCategory(category);

      // 선택한 카테고리를 중앙으로 스크롤
      const container = scrollContainerRef.current;
      const button = e.currentTarget as HTMLElement;
      if (container && button) {
        const containerWidth = container.offsetWidth;
        const buttonLeft = button.offsetLeft;
        const buttonWidth = button.offsetWidth;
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
          <div className="flex-1 flex gap-2 overflow-x-auto scrollbar-hide">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setFilterCategory(category)}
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
              {categories.filter(cat => cat !== "전체").map((category) => {
                const categoryProducts = filterCategory === "전체"
                  ? filteredProducts.filter(p => p.majorCategory === category)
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
                      ref={scrollContainerRef}
                      className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide"
                      onMouseDown={handleMouseDown}
                      onMouseMove={handleMouseMove}
                      onMouseUp={handleMouseUp}
                      onMouseLeave={handleMouseLeave}
                    >
                      {categoryProducts.map((product) => (
                        <div
                          key={product.id}
                          onClick={() => navigate(`/product/${product.id}`)}
                          className="flex-shrink-0 w-[120px] h-[120px] bg-[#F4F7F8] rounded-xl overflow-hidden cursor-pointer"
                        >
                          <img
                            src={product.thumnail}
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