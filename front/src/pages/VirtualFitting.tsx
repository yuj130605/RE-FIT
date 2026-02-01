import { useState, useEffect, useCallback, useRef } from "react";
import { getUserProfileApi } from "@/api/user";
import { useNavigate, useSearchParams } from "react-router";
import { X, MessageCircle, Pin, Filter, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { getMyClothesApi, searchPublicClothesApi } from "@/api/clothes";
import { getWishlistApi } from "@/api/wishlist";
import { getCategoriesApi, getStylesApi } from "@/api/metadata";
import { simulateFittingApi } from "@/api/fitting";
import type { CategoryResponse, StyleOrBodyTypeResponse } from "@/types/metadata";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

type BodyPart = "head" | "top" | "bottom" | "shoes" | null;

interface FittingProduct {
  id: number;
  name?: string; 
  imageUrl: string;
  price?: number;
}

// Marketplace Filter Interface
interface CategoryFilters {
  styles: string[];
  subCategory: string;
  minPrice?: number;
  maxPrice?: number;
  priceBasis: 'PRICE' | 'BID';
  sort: 'LATEST' | 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC';
  source: 'ALL' | 'MY_CLOSET' | 'WISHLIST'; // Changed from myClosetOnly boolean
  searchQuery?: string;
}

interface CategoryRow {
  id: Exclude<BodyPart, null>;
  name: string;
  items: FittingProduct[];
  filters: CategoryFilters;
  isLoading: boolean;
  showFilters: boolean;
}

const DEFAULT_FILTERS: CategoryFilters = {
  styles: [],
  subCategory: '',
  sort: 'LATEST',
  source: 'ALL',
  priceBasis: 'PRICE',
  searchQuery: ''
};

const SORT_OPTIONS = [
  { value: 'LATEST', label: '최신순' },
  { value: 'POPULAR', label: '인기순' },
  { value: 'PRICE_ASC', label: '가격 낮은순' },
  { value: 'PRICE_DESC', label: '가격 높은순' },
] as const;

export default function VirtualFitting() {
  const navigate = useNavigate();
  const userId = useSelector((state: RootState) => state.auth?.userId ?? 1);

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [styles, setStyles] = useState<StyleOrBodyTypeResponse[]>([]); 
  const [isLoading, setIsLoading] = useState(true);
  
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [selectedClothes, setSelectedClothes] = useState<Record<Exclude<BodyPart, null>, FittingProduct | null>>({
    head: null, top: null, bottom: null, shoes: null,
  });

  const [fittingResultUrl, setFittingResultUrl] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [pinnedCategories, setPinnedCategories] = useState<Set<Exclude<BodyPart, null>>>(new Set());

  const [categoryRows, setCategoryRows] = useState<Record<string, CategoryRow>>({
    head: { id: "head", name: "모자/소품", items: [], filters: { ...DEFAULT_FILTERS }, isLoading: false, showFilters: false },
    top: { id: "top", name: "상의", items: [], filters: { ...DEFAULT_FILTERS }, isLoading: false, showFilters: false },
    bottom: { id: "bottom", name: "하의", items: [], filters: { ...DEFAULT_FILTERS }, isLoading: false, showFilters: false },
    shoes: { id: "shoes", name: "신발", items: [], filters: { ...DEFAULT_FILTERS }, isLoading: false, showFilters: false },
  });

  const scrollRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const [categoriesRes, stylesRes] = await Promise.all([
          getCategoriesApi(),
          getStylesApi()
        ]);
        setCategories(categoriesRes);
        setStyles(stylesRes);
      } catch (error) {
        console.error("Failed to load metadata", error);
      }
    };
    loadData();
  }, []); 

  useEffect(() => {
    const loadUserProfile = async () => {
      if (!userId) return;
      try {
        const profileRes = await getUserProfileApi(userId);
        if (profileRes.avatarUrl) {
            setAvatarUrl(profileRes.avatarUrl);
        }
      } catch (error) {
        console.error("Failed to load user profile", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (userId) {
        loadUserProfile();
    } else {
        setIsLoading(false); 
    }
  }, [userId]);

  const [searchParams] = useSearchParams();

  // URL 파라미터로 넘어온 의류 정보 로드
  useEffect(() => {
    const loadFromParams = async () => {
      const topId = searchParams.get('topId');
      const bottomId = searchParams.get('bottomId');
      const shoesId = searchParams.get('shoesId');
      const headId = searchParams.get('headId');
      
      if (!topId && !bottomId && !shoesId && !headId) return;

      const ids = { head: headId, top: topId, bottom: bottomId, shoes: shoesId };
      const newSelected = { ...selectedClothes };
      
      const promises = Object.entries(ids).map(async ([key, id]) => {
        if (id) {
          try {
            const detail = await import('@/api/clothes').then(m => m.getClothesDetailApi(Number(id)));
            newSelected[key as Exclude<BodyPart, null>] = {
              id: Number(id),
              name: detail.productName,
              imageUrl: detail.thumbnail,
              price: detail.price
            };
          } catch (e) {
            console.error(`Failed to fetch detail for ${key}: ${id}`, e);
          }
        }
      });

      await Promise.all(promises);
      setSelectedClothes(newSelected);
    };

    loadFromParams();
  }, [searchParams]);

  // Helpers
  const getCategoryInfo = useCallback((part: string): { majorIds: number[], subId?: number } | undefined => {
    const majorMap: Record<string, string> = {
      head: "소품", top: "상의", bottom: "바지", shoes: "신발"
    };
    const targetName = majorMap[part];
    const majorCat = categories.find(c => c.name === targetName);
    if (!majorCat) return undefined;

    let subId: number | undefined = undefined;
    if (part === "head") {
        const subCat = majorCat.children?.find(c => c.name === "모자");
        if (subCat) subId = subCat.id;
    }
    return { majorIds: [majorCat.id], subId };
  }, [categories]);

  const abortControllers = useRef<Record<string, AbortController | null>>({});

  const fetchProductsForRow = useCallback(async (rowId: string, filters: CategoryFilters) => {
      // Abort previous request for this row
      if (abortControllers.current[rowId]) {
          abortControllers.current[rowId]?.abort();
      }
      const controller = new AbortController();
      abortControllers.current[rowId] = controller;

      setCategoryRows(prev => ({
        ...prev,
        [rowId]: { ...prev[rowId], isLoading: true }
      }));

      try {
        const catInfo = getCategoryInfo(rowId);
        
        if (!catInfo) {
             setCategoryRows(prev => ({ ...prev, [rowId]: { ...prev[rowId], isLoading: false } }));
             return;
        }

        const { majorIds, subId } = catInfo;
        const majorCategoryId = majorIds[0];
        
        // --- DEBOUNCE LOGIC for Search ---
        // If there is a search query, we might want to delay slightly? 
        // Actually, preventing race condition via AbortController is usually enough 
        // but we should checking if aborted before updating state.
        
        let items: FittingProduct[] = [];

        // 1. My Closet Mode
        if (filters.source === 'MY_CLOSET') {
             // ... (My Closet Logic - typically no search query support in API yet, but if supported add here)
             const params: any = { page: 1, size: 20 };
             if (subId) params.category = [subId];
             else {
                const majorCat = categories.find(c => c.id === majorCategoryId);
                if (majorCat?.children?.length) params.category = [majorCategoryId, ...majorCat.children.map(c => c.id)];
                else params.category = [majorCategoryId];
             }

             // Check if API supports search? (Assuming not for MyCloset based on current knowledge)
             // If user typed in MyCloset, we might filter client side or ignore?
             // For now ignoring search in MyCloset as per previous steps.

             const res = await getMyClothesApi(userId, params); // No signal support in API wrapper yet? 
             // Ideally we pass signal to axios, but if wrapper doesn't support it, we just ignore result.
             
             items = res.items.map(item => ({
                id: item.clothesId, imageUrl: item.imageUrl, price: item.purchasePrice ?? undefined,
             }));
        
        // 2. Wishlist Mode
        } else if (filters.source === 'WISHLIST') {
             const typeMap: Record<string, string> = {
                head: "HAT", top: "TOP", bottom: "BOTTOM", shoes: "SHOES"
             };
             const res = await getWishlistApi({
                type: typeMap[rowId], page: 1, size: 20
             });
             items = res.items.map(item => ({
                id: item.clothesId, name: item.name, imageUrl: item.imageUrl, price: item.price
             }));

        // 3. Public Search Mode ('ALL')
        } else {
             const params: any = { page: 1, limit: 20 };

             if (filters.sort === 'LATEST') params.sort = 'LATEST';
             else if (filters.sort === 'POPULAR') params.sort = 'POPULAR';
             else if (filters.sort === 'PRICE_ASC') { params.sort = 'LATEST'; params.priceOrder = 'ASC'; params.priceBasis = filters.priceBasis; }
             else if (filters.sort === 'PRICE_DESC') { params.sort = 'LATEST'; params.priceOrder = 'DESC'; params.priceBasis = filters.priceBasis; }

             if (filters.minPrice) { params.minPrice = filters.minPrice; params.priceBasis = filters.priceBasis; }
             if (filters.maxPrice) { params.maxPrice = filters.maxPrice; params.priceBasis = filters.priceBasis; }
             
             if (filters.searchQuery) params.keyword = filters.searchQuery;

             if (filters.styles.length > 0 && styles.length > 0) {
                 const mappedStyleIds = filters.styles.map(sName => styles.find(s => s.name === sName)?.id).filter(Boolean);
                 if (mappedStyleIds.length) params.styleIds = mappedStyleIds;
             }

             if (subId) params.subCategory = subId;
             else params.majorCategory = majorCategoryId;
             
             if (subId) params.subCategory = subId;
             else params.majorCategory = majorCategoryId;
             
             console.log(`[VirtualFitting DEBUG] ${rowId} searching with:`, params);
             const res = await searchPublicClothesApi(params);
             items = res.items.map((item: any) => ({
                id: item.clothesId, name: item.productName || item.name, imageUrl: item.imageUrl, price: item.price
             }));
        }
        
        if (controller.signal.aborted) return;

        setCategoryRows(prev => ({
            ...prev,
            [rowId]: { ...prev[rowId], items, isLoading: false }
        }));
      } catch (e) {
        if (controller.signal.aborted) return;
        console.error(`Failed to load items for ${rowId}`, e);
        setCategoryRows(prev => ({ ...prev, [rowId]: { ...prev[rowId], isLoading: false } }));
      }
  }, [categories, userId, styles, getCategoryInfo]);

  // Effects to fetch products when filters change (No Debounce to match Marketplace behavior)
  useEffect(() => { 
      if (categories.length) fetchProductsForRow('head', categoryRows.head.filters); 
  }, [categoryRows.head.filters, fetchProductsForRow, categories.length]);

  useEffect(() => { 
      if (categories.length) fetchProductsForRow('top', categoryRows.top.filters); 
  }, [categoryRows.top.filters, fetchProductsForRow, categories.length]);
  
  useEffect(() => { 
      if (categories.length) fetchProductsForRow('bottom', categoryRows.bottom.filters); 
  }, [categoryRows.bottom.filters, fetchProductsForRow, categories.length]);

  useEffect(() => { 
      if (categories.length) fetchProductsForRow('shoes', categoryRows.shoes.filters); 
  }, [categoryRows.shoes.filters, fetchProductsForRow, categories.length]);

  const updateRowFilter = (rowId: string, newFilters: Partial<CategoryFilters>) => {
      setCategoryRows(prev => ({
          ...prev, 
          [rowId]: { 
              ...prev[rowId], 
              filters: { ...prev[rowId].filters, ...newFilters },
              items: [], // Clear items to give immediate feedback
              isLoading: true // Show loading state immediately
          }
      }));
  };
  
  const toggleRowFilterPanel = (rowId: string) => {
      setCategoryRows(prev => ({
          ...prev, [rowId]: { ...prev[rowId], showFilters: !prev[rowId].showFilters }
      }));
  };

  const scrollRow = (rowId: string, direction: 'left' | 'right') => {
      const container = scrollRefs.current[rowId];
      if (container) {
          const scrollAmount = 200;
          container.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
      }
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

        const catInfo = getCategoryInfo(part);
        if (!catInfo) continue;
        
        const { majorIds, subId } = catInfo;
        const majorCategoryId = majorIds[0];

        try {
          // Public Search params
          const params: any = {
             majorCategory: majorCategoryId,
             page: 1, limit: 100
          };
          if (subId) {
             params.subCategory = subId;
             delete params.majorCategory; // If subCategory is present, usually major is optional or handled by sub. But let's check API.
             // Actually searchPublicClothesApi takes both. if sub is present, it filters by sub.
             // Let's keep major just in case, or follow fetchProducts logic.
             // In fetchProducts: if subId -> params.subCategory = subId (and no majorCategory set in else block).
             // Let's mimic that.
             params.subCategory = subId;
             delete params.majorCategory;
          }

          const res = await searchPublicClothesApi(params);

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

  const handleSimulate = async () => {
    // 1. Collect selected IDs
    const clothesIds: number[] = [];
    Object.values(selectedClothes).forEach((item) => {
        if (item) clothesIds.push(item.id);
    });

    if (clothesIds.length === 0) {
        alert("최소 한 개 이상의 아이템을 선택해주세요.");
        return;
    }

    // 2. Call API
    try {
        setIsSimulating(true);
        const response = await simulateFittingApi({ clothesIds });
        if (response.resultImageUrl) {
            setFittingResultUrl(response.resultImageUrl);
        } else {
            alert("피팅 결과 이미지가 없습니다.");
        }
    } catch (error) {
        console.error("Simulation failed", error);
        alert("가상 피팅 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
        setIsSimulating(false);
    }
  };

  const handleReset = () => {
    setFittingResultUrl(null);
    setSelectedClothes({
        head: null,
        top: null,
        bottom: null,
        shoes: null,
    });
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-24">
      {/* Header */}
      <Header title="RE:FIT" showLogo={true} />

      {/* Main Content */}
      <div className="pt-[60px]">
        <div className="px-[24px] py-[11px] pt-[16px] pr-[24px] pb-[8px] pl-[24px]">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">가상 피팅</h1>
          <p className="text-sm text-gray-500">AI로 나에게 어울리는 코디를 확인하세요</p>
        </div>

        {/* Avatar Display Area */}
        <div className="px-6 pb-2">
          <div className="relative flex flex-col items-center justify-center">
            {/* Virtual Fitting Display - Adjusted height to be less dominant */}
            <div className="relative mb-4 w-[200px] h-[360px] bg-gradient-to-b from-[#F4F7F8] to-[#E8EDEF] rounded-2xl flex items-center justify-center overflow-hidden shadow-inner">
              
              {/* Background Avatar */}
              {!isSimulating && !fittingResultUrl && avatarUrl && (
                  <img src={avatarUrl} alt="My Avatar" className="absolute inset-0 w-full h-full object-cover" />
              )}

              {isSimulating ? (
                  <div className="flex flex-col items-center gap-3 z-10">
                      <div className="w-10 h-10 border-4 border-[#54738C] border-t-transparent rounded-full animate-spin" />
                  </div>
              ) : fittingResultUrl ? (
                  <div className="relative w-full h-full z-10">
                      <img src={fittingResultUrl} alt="Fitting Result" className="w-full h-full object-cover" />
                      <button onClick={() => setFittingResultUrl(null)} className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1">
                         <X className="w-4 h-4" />
                      </button>
                  </div>
              ) : (
                  <>
                     {!Object.values(selectedClothes).some(Boolean) && !avatarUrl && (
                        <p className="text-gray-400 text-xs text-center">아이템을<br/>선택하세요</p>
                     )}
                     {(["head", "top", "bottom", "shoes"] as const).map((part) => {
                        const item = selectedClothes[part];
                        // Adjusted positions for smaller avatar
                        const positions = {
                           head: "top-2 left-1/2 -translate-x-1/2 w-[60px]",
                           top: "top-[70px] left-1/2 -translate-x-1/2 w-[100px]",
                           bottom: "top-[180px] left-1/2 -translate-x-1/2 w-[100px]",
                           shoes: "bottom-2 left-1/2 -translate-x-1/2 w-[70px]"
                        };
                        if (!item) return null;
                        return (
                           <div key={part} className={`absolute ${positions[part]}`}>
                              <img src={item.imageUrl} alt={item.name || "clothing item"} className="w-full object-contain mix-blend-multiply" />
                              <button onClick={() => setSelectedClothes(p => ({...p, [part]: null}))} className="absolute -top-1 -right-1 w-4 h-4 bg-black/70 rounded-full flex items-center justify-center">
                                 <X className="w-3 h-3 text-white" />
                              </button>
                              <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    togglePin(part);
                                }}
                                className={`absolute -top-1 -left-1 w-4 h-4 rounded-full flex items-center justify-center transition-colors ${pinnedCategories.has(part)
                                    ? "bg-[#F57F7A]"
                                    : "bg-white/90 hover:bg-white"
                                    }`}
                                >
                                <Pin className={`w-2.5 h-2.5 ${pinnedCategories.has(part) ? "text-white fill-white" : "text-gray-600"}`} />
                              </button>
                           </div>
                        );
                     })}
                  </>
              )}
            </div>

            {/* Simulation Controls */}
            <div className="flex gap-2 w-full max-w-[280px] mb-6">
                {!fittingResultUrl ? (
                    <>
                      <button 
                        onClick={handleSimulate} 
                        disabled={isSimulating || !Object.values(selectedClothes).some(Boolean)}
                        className="flex-1 bg-[#54738C] text-white py-3 rounded-xl text-sm font-bold shadow-md hover:bg-[#435c70] disabled:opacity-50 disabled:shadow-none transition-all"
                      >
                        {isSimulating ? "피팅 중..." : "AI 피팅 실행"}
                      </button>
                      <button 
                        onClick={handleRandomRecommendation}
                        disabled={isSimulating || isLoading}
                        className="px-4 bg-[#2281B9] text-white py-3 rounded-xl text-sm font-bold shadow-md hover:bg-[#1a6a9b] transition-all disabled:opacity-50"
                      >
                        랜덤
                      </button>
                    </>
                ) : (
                    <button onClick={handleReset} className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl text-sm font-bold hover:bg-gray-300">
                        다시하기
                    </button>
                )}
            </div>
          </div>
        </div>

        {/* Marketplace Style Rows */}
        <div className="space-y-8 px-6">
           {(["head", "top", "bottom", "shoes"] as const).map(rowId => {
              const row = categoryRows[rowId];
              
              // Helper to update specific row filters
              const updateFilters = (newFilters: Partial<CategoryFilters>) => updateRowFilter(rowId, newFilters);
              
              return (
                  <div key={rowId} className="relative group/list">
                      {/* Header & Filter Toggle */}
                      <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                             <h3 className="text-[16px] font-bold text-[#11181c]">{row.name}</h3>
                          </div>
                          <button
                            onClick={() => toggleRowFilterPanel(rowId)}
                            className={`p-2 rounded-full transition-colors ${row.showFilters ? 'bg-[#54738C] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                          >
                            <Filter size={16} />
                          </button>
                      </div>

                      {/* Filter Panel */}
                      {row.showFilters && (
                        <div className="mb-4 space-y-4 bg-[#F8FAFB] p-4 rounded-xl border border-gray-100">
                          {/* 0. Search Bar */}
                          <div className="relative">
                                <input 
                                    type="text" 
                                    placeholder="검색어 입력..." 
                                    value={row.filters.searchQuery || ''}
                                    onChange={(e) => updateRowFilter(rowId, { searchQuery: e.target.value })} 
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                           e.currentTarget.blur();
                                        }
                                    }}
                                    className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-xs focus:ring-[#54738C] focus:border-[#54738C] outline-none"
                                />
                                <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                          </div>

                          {/* 1. Sort & Source */}
                          <div className="flex flex-col gap-3">
                             <div className="flex bg-gray-100 p-1 rounded-lg">
                                {(['ALL', 'MY_CLOSET', 'WISHLIST'] as const).map(src => (
                                    <button
                                        key={src}
                                        onClick={() => updateFilters({ source: src })}
                                        className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                                            row.filters.source === src 
                                            ? 'bg-white text-[#54738C] shadow-sm' 
                                            : 'text-gray-400 hover:text-gray-600'
                                        }`}
                                    >
                                        {src === 'ALL' ? '전체' : src === 'MY_CLOSET' ? '내 옷장' : '관심 상품'}
                                    </button>
                                ))}
                             </div>

                             <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-gray-700 whitespace-nowrap">정렬</span>
                                <select
                                    value={row.filters.sort}
                                    onChange={(e) => updateFilters({ sort: e.target.value as any })}
                                    className="bg-white border border-gray-200 text-gray-700 text-xs rounded-lg focus:ring-[#54738C] focus:border-[#54738C] block w-full p-2"
                                >
                                    {SORT_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                             </div>
                          </div>

                          {/* 2. Price Range (Simple Inputs) - Only for Public Search */}
                          {row.filters.source === 'ALL' && (
                              <div className="bg-white p-3 rounded-lg border border-gray-200">
                                    <div className="flex items-center justify-between mb-2">
                                         <span className="text-xs font-bold text-gray-700">가격 범위</span>
                                         <div className="flex bg-gray-100 rounded-md p-0.5">
                                             <button onClick={() => updateFilters({ priceBasis: 'PRICE' })} className={`px-2 py-0.5 text-[10px] rounded-sm ${row.filters.priceBasis === 'PRICE' ? 'bg-white shadow-sm font-bold text-[#54738C]' : 'text-gray-400'}`}>판매가</button>
                                             <button onClick={() => updateFilters({ priceBasis: 'BID' })} className={`px-2 py-0.5 text-[10px] rounded-sm ${row.filters.priceBasis === 'BID' ? 'bg-white shadow-sm font-bold text-[#54738C]' : 'text-gray-400'}`}>입찰가</button>
                                         </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            placeholder="최소원"
                                            value={row.filters.minPrice || ''}
                                            onChange={(e) => updateFilters({ minPrice: e.target.value ? Number(e.target.value) : undefined })}
                                            className="w-full bg-gray-50 px-2 py-1.5 text-xs border border-transparent rounded focus:bg-white focus:border-[#54738C] outline-none"
                                        />
                                        <span className="text-gray-300">~</span>
                                        <input
                                            type="number"
                                            placeholder="최대원"
                                            value={row.filters.maxPrice || ''}
                                            onChange={(e) => updateFilters({ maxPrice: e.target.value ? Number(e.target.value) : undefined })}
                                            className="w-full bg-gray-50 px-2 py-1.5 text-xs border border-transparent rounded focus:bg-white focus:border-[#54738C] outline-none"
                                        />
                                    </div>
                              </div>
                          )}
                          
                          {/* 3. Styles - Only for Public Search */}
                          {row.filters.source === 'ALL' && styles.length > 0 && (
                              <div>
                                <h4 className="text-xs font-bold text-gray-700 mb-2">스타일</h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {styles.slice(0, 10).map(s => {
                                        const isSelected = row.filters.styles.includes(s.name);
                                        return (
                                            <button
                                                key={s.id}
                                                onClick={() => {
                                                    const newStyles = isSelected 
                                                        ? row.filters.styles.filter(st => st !== s.name)
                                                        : [...row.filters.styles, s.name];
                                                    updateFilters({ styles: newStyles });
                                                }}
                                                className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors ${isSelected 
                                                    ? 'bg-[#54738C] text-white border-[#54738C]' 
                                                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}
                                            >
                                                {s.name}
                                            </button>
                                        );
                                    })}
                                </div>
                              </div>
                          )}

                          {/* Reset Button */}
                          <button 
                            onClick={() => updateFilters({ ...DEFAULT_FILTERS })}
                            className="w-full py-2 flex items-center justify-center gap-1 text-xs text-gray-500 hover:text-gray-800 transition-colors"
                          >
                            <RotateCcw size={12} /> 필터 초기화
                          </button>
                        </div>
                      )}

                      {/* Horizontal List with Scroll Buttons */}
                      <div className="relative group/scroll">
                          {/* Left Button */}
                          <button
                            onClick={() => scrollRow(rowId, 'left')}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center bg-white/80 rounded-full shadow-md backdrop-blur-sm text-gray-600 hover:bg-white transition-opacity opacity-0 group-hover/scroll:opacity-100 disabled:opacity-0"
                          >
                            <ChevronLeft size={18} />
                          </button>

                          {/* Item List */}
                          <div 
                             ref={el => { scrollRefs.current[rowId] = el; }}
                             className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x min-h-[160px]"
                          >
                              {row.isLoading ? (
                                  <div className="flex items-center justify-center w-full h-[150px]">
                                      <div className="w-6 h-6 border-2 border-[#54738C] border-t-transparent rounded-full animate-spin" />
                                  </div>
                              ) : row.items.length > 0 ? (
                                  row.items.map(product => (
                                      <div key={product.id} className="flex-shrink-0 w-[120px] snap-start">
                                          <div 
                                            onClick={() => setSelectedClothes(prev => ({ ...prev, [rowId]: product }))}
                                            className={`relative w-[120px] h-[120px] bg-[#F4F7F8] rounded-xl overflow-hidden cursor-pointer border transition-all ${
                                                selectedClothes[rowId]?.id === product.id 
                                                ? "border-[#54738C] ring-2 ring-[#54738C]/20" 
                                                : "border-transparent hover:border-gray-200"
                                            }`}
                                          >
                                              <img src={product.imageUrl} alt={product.name || "상품"} className="w-full h-full object-cover" />
                                              {selectedClothes[rowId]?.id === product.id && (
                                                  <div className="absolute inset-0 bg-[#54738C]/10 flex items-center justify-center">
                                                      <div className="bg-[#54738C] text-white p-1 rounded-full shadow-sm">
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                                      </div>
                                                  </div>
                                              )}
                                          </div>
                                          <div className="mt-1.5 px-0.5">
                                              <p className="text-xs font-medium text-gray-900 truncate">{product.name || "상품"}</p>
                                              <p className="text-xs font-bold text-[#54738C]">
                                                  {product.price ? `₩${product.price.toLocaleString()}` : ""}
                                              </p>
                                          </div>
                                      </div>
                                  ))
                              ) : (
                                  <div className="w-full py-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                      <p className="text-xs text-gray-400">상품이 없습니다</p>
                                  </div>
                              )}
                          </div>

                          {/* Right Button */}
                          <button
                            onClick={() => scrollRow(rowId, 'right')}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center bg-white/80 rounded-full shadow-md backdrop-blur-sm text-gray-600 hover:bg-white transition-opacity opacity-0 group-hover/scroll:opacity-100 disabled:opacity-0"
                          >
                            <ChevronRight size={18} />
                          </button>
                      </div>
                  </div>
              );
           })}
        </div>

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
      
      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}