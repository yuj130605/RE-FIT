import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { Plus, RefreshCcw, ChevronRight, ChevronLeft, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getMyClothesApi } from "@/api/clothes";
import { getCategoriesApi } from "@/api/metadata";
import { getUserProfileApi } from "@/api/user";
import type { MyClothes } from "@/types/clothes";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import FloatingChatButton from "@/components/FloatingChatButton";

export default function Closet() {
  const navigate = useNavigate();
  const { userId: paramUserId } = useParams<{ userId: string }>();

  // Redux
  const authUserId = useSelector((state: RootState) => state.auth.userId);

  // Determine target user ID (param takes precedence, then auth user)
  const targetUserId = paramUserId ? Number(paramUserId) : authUserId;
  const isMine = !paramUserId || (authUserId !== null && Number(paramUserId) === authUserId);

  const [closetOwnerNickname, setClosetOwnerNickname] = useState("");
  const [products, setProducts] = useState<MyClothes.Item[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>("전체");
  const [searchQuery] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);

  const scrollRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const scroll = (category: string, direction: 'left' | 'right') => {
    const container = scrollRefs.current[category];
    if (container) {
      const scrollAmount = 300; // Adjust as needed
      container.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // Categories & Pagination
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>(["전체"]);

  // Per-category pagination state for "All" view
  const [categoryPages, setCategoryPages] = useState<Record<string, number>>({});
  const [categoryHasMore, setCategoryHasMore] = useState<Record<string, boolean>>({});
  const [isFetchingMore, setIsFetchingMore] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getCategoriesApi();
        setAllCategories(data);
        const mainNames = data.map((c: any) => c.name);
        setCategories(["전체", ...mainNames]);

        // Initialize pagination states
        const initialPages: Record<string, number> = {};
        const initialHasMore: Record<string, boolean> = {};
        mainNames.forEach(name => {
          initialPages[name] = 0;
          initialHasMore[name] = true;
        });
        setCategoryPages(initialPages);
        setCategoryHasMore(initialHasMore);
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    if (targetUserId) {
      // If viewing someone else, get their nickname for the header
      if (!isMine) {
        getUserProfileApi(targetUserId).then(res => {
          setClosetOwnerNickname(res.nickname);
        }).catch(err => console.error(err));
      }
    }
  }, [targetUserId, isMine]);

  useEffect(() => {
    if (targetUserId && allCategories.length > 0) {
      fetchMyClothes();
    }
  }, [filterCategory, targetUserId, allCategories]);

  // Initial fetch or tab switch
  const fetchMyClothes = async () => {
    if (!targetUserId || allCategories.length === 0) return;

    setIsLoading(true);
    try {
      if (filterCategory === "전체") {
        const fetchPromises = allCategories.map(async (cat: any) => {
          const ids = [cat.id];
          if (cat.children) cat.children.forEach((child: any) => ids.push(child.id));

          const res = await getMyClothesApi(targetUserId, { category: ids, page: 0, size: 20 });
          const items = res.items || [];

          setCategoryHasMore(prev => ({ ...prev, [cat.name]: items.length === 20 }));
          setCategoryPages(prev => ({ ...prev, [cat.name]: 0 }));
          return items;
        });

        const results = await Promise.all(fetchPromises);
        setProducts(results.flat());
      } else {
        const target = allCategories.find((c: any) => c.name === filterCategory);
        if (target) {
          const ids = [target.id];
          if (target.children) target.children.forEach((child: any) => ids.push(child.id));
          const res = await getMyClothesApi(targetUserId, { category: ids, page: 0, size: 200 });
          setProducts(res.items || []);
        }
      }
    } catch (error) {
      console.error("Failed to fetch clothes:", error);
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Lazy Load more for a specific category in "All" view
  const loadMoreForCategory = async (categoryName: string) => {
    if (!targetUserId || isFetchingMore[categoryName] || !categoryHasMore[categoryName]) return;

    const targetCategory = allCategories.find(c => c.name === categoryName);
    if (!targetCategory) return;

    setIsFetchingMore(prev => ({ ...prev, [categoryName]: true }));
    try {
      const nextPage = (categoryPages[categoryName] || 0) + 1;
      const ids = [targetCategory.id];
      if (targetCategory.children) targetCategory.children.forEach((child: any) => ids.push(child.id));

      const res = await getMyClothesApi(targetUserId, {
        category: ids,
        page: nextPage,
        size: 20
      });

      const newItems = res.items || [];
      if (newItems.length > 0) {
        setProducts(prev => {
          // Avoid duplicates
          const existingIds = new Set(prev.map(p => p.clothesId));
          const uniqueNewItems = newItems.filter(p => !existingIds.has(p.clothesId));
          return [...prev, ...uniqueNewItems];
        });
        setCategoryPages(prev => ({ ...prev, [categoryName]: nextPage }));
      }
      setCategoryHasMore(prev => ({ ...prev, [categoryName]: newItems.length === 20 }));
    } catch (error) {
      console.error(`Failed to fetch more for ${categoryName}:`, error);
    } finally {
      setIsFetchingMore(prev => ({ ...prev, [categoryName]: false }));
    }
  };

  const handleHorizontalScroll = (e: React.UIEvent<HTMLDivElement>, categoryName: string) => {
    if (filterCategory !== "전체") return;

    const { scrollLeft, scrollWidth, clientWidth } = e.currentTarget;
    // Reach end (50px threshold)
    if (scrollLeft + clientWidth >= scrollWidth - 50) {
      loadMoreForCategory(categoryName);
    }
  };

  const filteredProducts = products.filter((p) => (p.productName ?? "").toLowerCase().includes(searchQuery.toLowerCase()));

  // Interaction handlers
  const dragDistanceRef = useRef(0);
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    const slider = e.currentTarget;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - slider.offsetLeft;
    scrollLeftRef.current = slider.scrollLeft;
    dragDistanceRef.current = 0;
    slider.style.cursor = 'grabbing';
    slider.style.userSelect = 'none';
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    if (!isDraggingRef.current) return;
    const slider = e.currentTarget;
    const x = e.pageX - slider.offsetLeft;
    const walk = (x - startXRef.current) * 2;
    dragDistanceRef.current = Math.abs(x - startXRef.current);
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

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY)) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  const handleCategoryClick = (category: string, e?: React.MouseEvent) => {
    if (!isDraggingRef.current) {
      setFilterCategory(category);
      if (e) {
        const container = scrollContainerRef.current;
        const button = e.currentTarget as HTMLElement;
        if (container && button) {
          const containerWidth = container.offsetWidth;
          const buttonLeft = button.offsetLeft;
          const buttonWidth = button.offsetWidth;
          const scrollPosition = buttonLeft - (containerWidth / 2) + (buttonWidth / 2);
          container.scrollTo({ left: scrollPosition, behavior: 'smooth' });
        }
      }
    }
  };

  // Pull to Refresh
  const [startY, setStartY] = useState(0);
  const [pullOffset, setPullOffset] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0) setStartY(e.touches[0].pageY);
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    if (startY) {
      const currentY = e.touches[0].pageY;
      const offset = currentY - startY;
      if (offset > 0 && window.scrollY === 0) setPullOffset(Math.min(offset * 0.5, 80));
    }
  };
  const handleTouchEnd = () => {
    if (pullOffset > 60) onRefresh();
    setPullOffset(0);
    setStartY(0);
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchMyClothes();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  return (
    <div
      className="min-h-screen bg-white max-w-md mx-auto pb-20 relative"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="absolute top-0 left-0 right-0 flex justify-center items-center overflow-hidden transition-all duration-200 pointer-events-none"
        style={{ height: `${pullOffset}px`, opacity: pullOffset / 80 }}
      >
        <div className={`p-2 bg-white rounded-full shadow-md ${isRefreshing ? 'animate-spin' : ''}`}>
          <RefreshCcw size={20} className="text-[#54738C]" />
        </div>
      </div>

      {!isMine ? (
        <div className="fixed top-0 left-0 right-0 bg-white z-50 max-w-md mx-auto border-b border-gray-100">
          <div className="flex items-center justify-between px-4 h-[56px]">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h1 className="text-lg font-semibold">{closetOwnerNickname}님의 옷장</h1>
            <div className="w-10" />
          </div>
        </div>
      ) : (
        <Header title="RE:FIT" showLogo={true} />
      )}

      <div className="pt-[56px]">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
          <div
            ref={scrollContainerRef}
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            className="flex-1 flex gap-2 overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing"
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
        </div>

        <div className="px-4 py-4">
          {isLoading && !isRefreshing ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-12 h-12 border-4 border-[#54738C] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-gray-500 text-sm mb-4">{isMine ? "등록된 옷이 없습니다" : "공개된 옷이 없습니다"}</p>
              {isMine ? (
                <button onClick={() => navigate("/add-clothes")} className="px-6 py-3 bg-[#54738C] text-white rounded-lg text-sm">등록하기</button>
              ) : (
                <button onClick={() => navigate(-1)} className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg text-sm">뒤로가기</button>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              {categories.filter((cat) => cat !== "전체").map((category) => {
                const categoryProducts = filterCategory === "전체"
                  ? filteredProducts.filter((p) => (p.category?.majorCategory || p.category?.subCategory) === category)
                  : filterCategory === category ? filteredProducts : [];

                if (categoryProducts.length === 0) return null;

                return (
                  <div key={category} className="relative group">
                    <div
                      className="flex items-center justify-between mb-3 px-1 cursor-pointer"
                      onClick={() => handleCategoryClick(category)}
                    >
                      <div className="flex items-center gap-1">
                        <h3 className="text-[15px] font-semibold">{category}</h3>
                        <ChevronRight size={16} className="text-gray-400" />
                      </div>
                      {filterCategory === "전체" && (
                        <span className="text-[11px] text-gray-400">옆으로 드래그하여 더보기</span>
                      )}
                    </div>

                    <div className="relative group/list">
                      {/* Left Button */}
                      <button
                        onClick={(e) => { e.stopPropagation(); scroll(category, 'left'); }}
                        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-white/80 backdrop-blur-sm rounded-full shadow-md flex items-center justify-center text-gray-700 opacity-0 group-hover/list:opacity-100 transition-opacity disabled:opacity-0"
                      >
                        <ChevronLeft size={18} />
                      </button>

                      <div
                        ref={(el) => { scrollRefs.current[category] = el; }}
                        onWheel={handleWheel}
                        onScroll={(e) => handleHorizontalScroll(e, category)}
                        className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide cursor-grab active:cursor-grabbing"
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseLeave}
                      >
                        {categoryProducts.map((product) => (
                          <div
                            key={product.clothesId}
                            onClick={() => { if (dragDistanceRef.current < 5) navigate(`/product/${product.clothesId}`); }}
                            className="flex-shrink-0 w-[120px] h-[120px] bg-gray-50 rounded-xl overflow-hidden shadow-sm"
                          >
                            <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />
                          </div>
                        ))}

                        {/* Loading more indicator inside the list */}
                        {filterCategory === "전체" && categoryHasMore[category] && (
                          <div className="flex-shrink-0 w-[120px] h-[120px] flex items-center justify-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-100">
                            {isFetchingMore[category] ? (
                              <Loader2 className="w-6 h-6 text-[#54738C] animate-spin" />
                            ) : (
                              <span className="text-[10px] text-gray-400 text-center px-2">당겨서 더 보기</span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Right Button */}
                      <button
                        onClick={(e) => { e.stopPropagation(); scroll(category, 'right'); }}
                        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 bg-white/80 backdrop-blur-sm rounded-full shadow-md flex items-center justify-center text-gray-700 opacity-0 group-hover/list:opacity-100 transition-opacity disabled:opacity-0"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {isMine && (
          <div className="fixed bottom-0 w-full max-w-md left-1/2 -translate-x-1/2 pointer-events-none z-40 h-0 overflow-visible">
            <button
              onClick={() => navigate("/add-clothes")}
              className="absolute bottom-40 right-6 w-14 h-14 bg-[#54738C] rounded-full flex items-center justify-center shadow-lg hover:bg-[#54738C]/90 transition-all hover:scale-110 pointer-events-auto"
            >
              <Plus size={24} className="text-white" />
            </button>
          </div>
        )}

        <FloatingChatButton />

        <BottomNav currentPage={isMine ? "closet" : undefined} />
      </div>
    </div>
  );
}