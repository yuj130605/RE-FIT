import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { X, MessageCircle, Pin } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getMyClothesApi, searchPublicClothesApi } from "@/api/clothes";
import { getWishlistApi } from "@/api/wishlist";
import { getCategoriesApi } from "@/api/metadata";
import type { CategoryResponse } from "@/types/metadata";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

type BodyPart = "head" | "top" | "bottom" | "shoes" | null;

type FilterTab = "myCloset" | "wishlist" | "all";

interface FittingProduct {
  id: number;
  name?: string; // name might be missing in some APIs
  imageUrl: string;
  price?: number;
}

export default function VirtualFitting() {
  const navigate = useNavigate();
  // Redux에서 로그인된 사용자 ID 가져오기 (없으면 1로 fallback or null logic)
  const userId = useSelector((state: RootState) => state.auth?.userId ?? 1);

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedPart, setSelectedPart] = useState<BodyPart>(null);
  const [products, setProducts] = useState<FittingProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const [selectedClothes, setSelectedClothes] = useState<Record<Exclude<BodyPart, null>, FittingProduct | null>>({
    head: null,
    top: null,
    bottom: null,
    shoes: null,
  });

  // 핀 고정 상태
  const [pinnedCategories, setPinnedCategories] = useState<Set<Exclude<BodyPart, null>>>(new Set());

  useEffect(() => {
    const loadData = async () => {
      try {
        const [categoriesRes] = await Promise.all([
          getCategoriesApi(),
        ]);
        setCategories(categoriesRes);
      } catch (error) {
        console.error("Failed to load initial data", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [userId]);

  // 부위별 카테고리 ID 찾기
  const getCategoryId = (part: Exclude<BodyPart, null>): number | undefined => {
    // API 카테고리 이름과 매핑
    const mapping: Record<string, string[]> = {
      head: ["모자", "HAT"],
      top: ["상의", "TOP"],
      bottom: ["하의", "BOTTOM"],
      shoes: ["신발", "SHOES"],
    };

    const targetNames = mapping[part];
    const category = categories.find(c => targetNames.includes(c.name));
    return category?.id;
  };

  const loadProducts = async () => {
    if (!selectedPart) return;

    setIsLoadingProducts(true);
    setProducts([]);

    try {
      const categoryId = getCategoryId(selectedPart);

      let fetchedProducts: FittingProduct[] = [];

      if (activeTab === "myCloset") {
        const res = await getMyClothesApi(userId, {
          category: categoryId ? [categoryId] : undefined,
          page: 1,
          size: 100
        });
        fetchedProducts = res.items.map(item => ({
          id: item.clothesId,
          // name: item.name, // Name is missing in MyClothes API
          imageUrl: item.imageUrl,
          // MyClothes.Item uses `purchasePrice` for stored price
          price: item.purchasePrice ?? undefined
        }));
      } else if (activeTab === "wishlist") {
        const typeMap: Record<Exclude<BodyPart, null>, string> = {
          head: "HAT",
          top: "TOP",
          bottom: "BOTTOM",
          shoes: "SHOES"
        };
        const res = await getWishlistApi({
          type: typeMap[selectedPart],
          page: 1,
          size: 100
        });
        fetchedProducts = res.items.map(item => ({
          id: item.clothesId,
          name: item.name,
          imageUrl: item.imageUrl,
          price: item.price
        }));
      } else { // "all" -> searchPublicClothesApi
        const res = await searchPublicClothesApi({
          majorCategory: categoryId,
          page: 1,
          limit: 100
        });
        fetchedProducts = res.items.map(item => ({
          id: item.clothesId,
          // name: item.name, // Name is missing in PublicClothes API
          imageUrl: item.imageUrl,
          price: item.price
        }));
      }

      setProducts(fetchedProducts);

    } catch (error) {
      console.error("Failed to load products", error);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  useEffect(() => {
    if (selectedPart) {
      loadProducts();
    }
  }, [selectedPart, activeTab, categories]);

  const handlePartClick = (part: BodyPart) => {
    if (part === selectedPart) return; // already selected
    setSelectedPart(part);
  };

  const closeModal = () => {
    setSelectedPart(null);
    setProducts([]);
    setActiveTab("all");
  };

  const togglePin = (category: Exclude<BodyPart, null>) => {
    setPinnedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

  const handleRandomRecommendation = async () => {
    try {
      setIsLoading(true);
      
      // Fetch all products from all categories
      const parts: Array<Exclude<BodyPart, null>> = ["head", "top", "bottom", "shoes"];
      const newSelectedClothes: Record<Exclude<BodyPart, null>, FittingProduct | null> = {
        head: null,
        top: null,
        bottom: null,
        shoes: null,
      };

      for (const part of parts) {
        // Skip pinned categories
        if (pinnedCategories.has(part)) {
          newSelectedClothes[part] = selectedClothes[part];
          continue;
        }

        const categoryId = getCategoryId(part);
        if (!categoryId) continue;

        try {
          // Fetch products from all items
          const res = await searchPublicClothesApi({
            majorCategory: categoryId,
            page: 1,
            limit: 100
          });

          if (res.items.length > 0) {
            // Select random item
            const randomIndex = Math.floor(Math.random() * res.items.length);
            const randomItem = res.items[randomIndex];
            newSelectedClothes[part] = {
              id: randomItem.clothesId,
              imageUrl: randomItem.imageUrl,
              price: randomItem.price
            };
          }
        } catch (error) {
          console.error(`Failed to load products for ${part}`, error);
        }
      }

      setSelectedClothes(newSelectedClothes);
    } catch (error) {
      console.error("Failed to generate random recommendation", error);
      alert("랜덤 추천 생성에 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20">
      {/* Header */}
      <Header title="RE:FIT" showLogo={true} />

      {/* Main Content */}
      <div className="pt-[60px]">
        <div className="px-[24px] py-[11px] pt-[16px] pr-[24px] pb-[8px] pl-[24px]">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">가상 피팅</h1>
          <p className="text-sm text-gray-500">AI로 나에게 어울리는 코디를 확인하세요</p>
        </div>

        {/* Avatar Display Area */}
        <div className="px-6 pb-8">
          <div className="relative flex flex-col items-center justify-center">
            {/* Virtual Fitting Display - No Avatar Image */}
            <div className="relative mb-4 w-[240px] h-[600px] bg-gradient-to-b from-[#F4F7F8] to-[#E8EDEF] rounded-2xl flex items-center justify-center">
              {/* Empty state message when no items selected */}
              {!selectedClothes.head && !selectedClothes.top && !selectedClothes.bottom && !selectedClothes.shoes && (
                <p className="text-gray-400 text-center px-8">아이템을 선택하거나<br/>랜덤 추천을 받아보세요</p>
              )}

              {/* Overlayed Clothes & Pins */}
              {(["head", "top", "bottom", "shoes"] as const).map((part) => {
                const item = selectedClothes[part];
                // Position styles per part
                const positions = {
                  head: "top-4 left-1/2 transform -translate-x-1/2 w-[100px] h-[100px]",
                  top: "top-[120px] left-1/2 transform -translate-x-1/2 w-[180px] h-[200px]",
                  bottom: "top-[320px] left-1/2 transform -translate-x-1/2 w-[180px] h-[180px]",
                  shoes: "bottom-4 left-1/2 transform -translate-x-1/2 w-[120px] h-[100px]"
                };

                if (!item) return null;

                return (
                  <div key={part} className={`absolute ${positions[part]}`}>
                    <img
                      src={item.imageUrl}
                      alt={item.name || "clothing item"}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                    <button
                      onClick={() => setSelectedClothes(prev => ({ ...prev, [part]: null }))}
                      className="absolute -top-2 -right-2 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center hover:bg-black transition-colors"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePin(part);
                      }}
                      className={`absolute -top-2 -left-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors ${pinnedCategories.has(part)
                        ? "bg-[#F57F7A]"
                        : "bg-white/90 hover:bg-white"
                        }`}
                    >
                      <Pin className={`w-3.5 h-3.5 ${pinnedCategories.has(part) ? "text-white fill-white" : "text-gray-600"}`} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Virtual Fitting Button */}
            <div className="flex gap-3 w-full max-w-[320px]">
              <button
                onClick={() => handlePartClick("top")}
                className="flex-1 bg-[#54738C] text-white py-4 rounded-xl text-base font-bold hover:bg-[#54738C]/90 transition-colors"
              >
                가상피팅 해보기
              </button>
              <button
                onClick={handleRandomRecommendation}
                disabled={isLoading}
                className="flex-1 bg-[#2281B9] text-white py-4 rounded-xl text-base font-bold hover:bg-[#2281B9]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "추천 중..." : "랜덤 추천"}
              </button>
            </div>
          </div>
        </div>

        {/* Product Selection Modal */}
        {selectedPart && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
            {/* Modal Content */}
            <div className="bg-white w-full rounded-t-3xl h-[80vh] flex flex-col">
              <div className="flex justify-between items-center px-4 py-3">
                <h2 className="text-lg font-bold">상품 선택</h2>
                <button onClick={closeModal}>
                  <X className="w-6 h-6" />
                </button>
              </div>
              {/* Tabs */}
              <div className="flex px-4 border-b">
                <button
                  className={`px-4 py-2 ${activeTab === 'all' ? 'border-b-2 border-primary font-bold' : ''}`}
                  onClick={() => setActiveTab('all')}
                >
                  전체
                </button>
                <button
                  className={`px-4 py-2 ${activeTab === 'myCloset' ? 'border-b-2 border-primary font-bold' : ''}`}
                  onClick={() => setActiveTab('myCloset')}
                >
                  내 옷장
                </button>
                <button
                  className={`px-4 py-2 ${activeTab === 'wishlist' ? 'border-b-2 border-primary font-bold' : ''}`}
                  onClick={() => setActiveTab('wishlist')}
                >
                  관심상품
                </button>
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto p-4">
                {isLoadingProducts ? (
                  <div className="flex justify-center items-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#54738C]" />
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {products.map(product => (
                      <div key={product.id} onClick={() => {
                        setSelectedClothes(prev => ({ ...prev, [selectedPart]: product }));
                        closeModal();
                      }}>
                        <div className="aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden mb-2">
                          <img src={product.imageUrl} alt={product.name || "clothing"} className="w-full h-full object-cover" />
                        </div>
                        {/* Only show name if it exists */}
                        {product.name && <p className="text-xs font-medium text-gray-900 truncate">{product.name}</p>}
                        {product.price !== undefined && (
                          <p className="text-xs text-gray-500">
                            {product.price > 0 ? `₩${product.price.toLocaleString()}` : "제안가"}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {!isLoadingProducts && products.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-40 text-gray-500">
                    <p>상품이 없습니다.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Chat Button */}
      <button
        onClick={() => navigate("/chat")}
        className="fixed bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full shadow-lg flex items-center justify-center hover:bg-[#2281B9]/90 transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

      {/* Bottom Navigation */}
      <BottomNav currentPage="virtualFitting" />
    </div>
  );
}