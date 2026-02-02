import CategoryFilter from "@/components/CategoryFilter";
import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Plus, X, GripVertical, Filter, Pin, Check, RotateCcw, ChevronLeft, ChevronRight, Sparkles, Shirt } from 'lucide-react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend, getEmptyImage } from 'react-dnd-html5-backend';
import { TouchBackend } from 'react-dnd-touch-backend';
import { CustomDragLayer } from '@/components/MarketplaceDragLayer';
import FloatingChatButton from "@/components/FloatingChatButton";
import { useSelector } from 'react-redux';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';

import { getCategoriesApi, getStylesApi } from '@/api/metadata';
import { searchPublicClothesApi, getMyClothesApi } from '@/api/clothes';
import type { CategoryResponse, StyleOrBodyTypeResponse } from '@/types/metadata';

// 1. Interface Update
interface CategoryFilters {
  styles: string[];
  subCategory: string;
  minPrice?: number;
  maxPrice?: number;
  priceBasis: 'PRICE' | 'BID';
  sort: 'LATEST' | 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC';
  myClosetOnly: boolean;
  searchQuery?: string; // Added
}


interface Category {
  id: string;
  name: string;
  items: any[];
  filters: CategoryFilters;
  pinnedProductIds?: Set<string>;
  page: number;
  hasMore: boolean;
  isLoading: boolean;
}

// Hardcoded constants removed in favor of API data

const DRAG_TYPE = 'CATEGORY';

type MarketplaceMode = 'NONE' | 'AI_RECOMMEND' | 'VIRTUAL_FITTING';

const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat1',
    name: '아우터',
    items: [],
    filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE', searchQuery: '' },
    page: 0,
    hasMore: true,
    isLoading: false,
  },
  {
    id: 'cat2',
    name: '상의',
    items: [],
    filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE', searchQuery: '' },
    page: 0,
    hasMore: true,
    isLoading: false,
  },
  {
    id: 'cat3',
    name: '바지',
    items: [],
    filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE', searchQuery: '' },
    page: 0,
    hasMore: true,
    isLoading: false,
  },
];




interface DraggableCategoryProps {
  category: Category;
  index: number;
  subCategories: string[];
  moveCategory: (dragIndex: number, hoverIndex: number) => void;
  removeCategory: (id: string) => void;
  updateCategoryFilters: (id: string, filters: CategoryFilters) => void;
  toggleProductPin: (categoryId: string, productId: string) => void;
  loadMoreItems: (categoryId: string) => void;
  apiCategories?: CategoryResponse[];
  apiStyles?: StyleOrBodyTypeResponse[];
  // New Mode Props
  mode: MarketplaceMode;
  selectedItems: Set<string>;
  onItemClick: (productId: string) => void;
  isPinningEnabled?: boolean;
}



function DraggableCategory({
  category,
  index,
  subCategories,
  moveCategory,
  removeCategory,
  updateCategoryFilters,
  // New props
  mode,
  selectedItems,
  onItemClick,

  loadMoreItems,
  apiCategories,
  apiStyles,
  isPinningEnabled = true, // Default to true or logic
  toggleProductPin,
}: DraggableCategoryProps) {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const observerTarget = useRef<HTMLDivElement>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [{ isDragging }, drag, preview] = useDrag({
    type: DRAG_TYPE,
    item: { index, id: category.id, name: category.name },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  useEffect(() => {
    preview(getEmptyImage(), { captureDraggingState: true });
  }, []);

  const [, drop] = useDrop({
    accept: DRAG_TYPE,
    hover: (item: { index: number }, monitor) => {
      if (!ref.current) return;
      const dragIndex = item.index;
      const hoverIndex = index;
      if (dragIndex === hoverIndex) return;

      const hoverBoundingRect = ref.current?.getBoundingClientRect();
      const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;
      const clientOffset = monitor.getClientOffset();
      const hoverClientY = clientOffset!.y - hoverBoundingRect.top;

      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) return;
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) return;

      moveCategory(dragIndex, hoverIndex);
      item.index = hoverIndex;
    },
  });

  preview(drop(ref));

  useEffect(() => {
    // If MyCloset mode is ON, we MUST have apiCategories loaded to know the sub-category IDs.
    // If apiCategories is empty, we skip fetching to avoid sending wrong/empty params.
    if (category.filters.myClosetOnly && (!apiCategories || apiCategories.length === 0)) {
      return;
    }

    if (category.page === 0 && category.hasMore && !category.isLoading) {
      loadMoreItems(category.id);
    }
  }, [category.page, category.hasMore, category.isLoading, category.id, loadMoreItems, apiCategories, category.filters.myClosetOnly]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && category.hasMore && !category.isLoading) {
          // For scrolling, also check validity
          if (category.filters.myClosetOnly && (!apiCategories || apiCategories.length === 0)) return;
          loadMoreItems(category.id);
        }
      },
      { threshold: 0.1, rootMargin: '0px 200px 0px 0px' }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => observer.disconnect();
  }, [category.hasMore, category.isLoading, loadMoreItems, category.id, apiCategories, category.filters.myClosetOnly]);


  return (
    <div ref={ref} className="relative group mb-6" style={{ opacity: isDragging ? 0.5 : 1 }}>
      {/* Header - Drag Handle Extended */}
      <div
        ref={(node) => { drag(node); }}
        className="flex items-center justify-between mb-3 px-4 py-2 rounded-lg cursor-grab active:cursor-grabbing touch-none select-none hover:bg-gray-50 transition-colors"
        style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1 pointer-events-none">
          <div className="text-gray-400">
            <GripVertical size={18} />
          </div>
          <h3 className="text-[15px] font-semibold text-[#11181c]">{category.name}</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setShowFilters(!showFilters);
            }}
            className={`transition-colors p-1 rounded-full hover:bg-gray-200 ${showFilters ? 'text-[#54738C]' : 'text-gray-400 hover:text-[#54738C]'}`}
          >
            <Filter size={18} />
          </button>
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              removeCategory(category.id);
            }}
            className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-gray-200"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <CategoryFilter
          filters={category.filters}
          onUpdate={(newFilters) => updateCategoryFilters(category.id, { ...category.filters, ...newFilters })}
          styles={apiStyles ?? []}
          subCategories={subCategories}
          showSearch={!category.filters.myClosetOnly}
          showPrice={!category.filters.myClosetOnly}
          renderSourceSelector={() => (
            <button
              onClick={() => updateCategoryFilters(category.id, {
                ...category.filters,
                myClosetOnly: !category.filters.myClosetOnly
              })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${category.filters.myClosetOnly ? 'bg-[#54738C] text-white' : 'bg-white text-gray-700 border border-gray-300'}`}
            >
              {category.filters.myClosetOnly ? '내 옷장 ON' : '내 옷장 OFF'}
            </button>
          )}
        />
      )}

      {/* Product List */}
      <div className="relative group/list">
        {/* Left Scroll Button */}
        <button
          onClick={() => {
            if (observerTarget.current?.parentElement) {
              observerTarget.current.parentElement.scrollBy({ left: -200, behavior: 'smooth' });
            }
          }}
          className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow-md z-10 opacity-0 group-hover/list:opacity-100 transition-opacity disabled:opacity-0"
        >
          <ChevronLeft size={20} className="text-gray-700" />
        </button>

        {/* Right Scroll Button */}
        <button
          onClick={() => {
            if (observerTarget.current?.parentElement) {
              observerTarget.current.parentElement.scrollBy({ left: 200, behavior: 'smooth' });
            }
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow-md z-10 opacity-0 group-hover/list:opacity-100 transition-opacity"
        >
          <ChevronRight size={20} className="text-gray-700" />
        </button>

        <div className="flex gap-3 overflow-x-auto py-3 scrollbar-hide snap-x snap-mandatory px-4 min-h-[120px]">
          {category.items.map((product) => {
            const isSelected = selectedItems.has(product.id);
            const isModeActive = mode !== 'NONE';

            return (
              <div key={product.id} className="relative flex-shrink-0 w-[120px] h-[120px] snap-center">
                <div
                  onClick={() => onItemClick(product.id)}
                  className={`w-full h-full bg-[#F4F7F8] rounded-xl overflow-hidden cursor-pointer relative transition-all duration-300 ${isSelected ? 'ring-2 ring-[#BC7F78] scale-105 shadow-md' : isModeActive ? 'opacity-80 hover:opacity-100' : ''
                    }`}
                >
                  <img src={product.thumnail} alt={product.productName} className="w-full h-full object-cover" />

                  {isModeActive && !isSelected && (
                    <div className="absolute inset-0 bg-black/5 transition-opacity hover:bg-transparent" />
                  )}

                  {isSelected && (
                    <div className="absolute inset-0 bg-[#BC7F78]/10 flex items-center justify-center transition-opacity duration-300">
                      {/* Overlay for selection */}
                    </div>
                  )}
                </div>

                {/* Selection Pin Button */}
                {(isModeActive || isSelected) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onItemClick(product.id);
                    }}
                    className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 shadow-md z-10 ${isSelected
                      ? "bg-[#BC7F78] scale-110"
                      : "bg-white hover:bg-gray-50 scale-100" // Unselected: visible white button
                      }`}
                  >
                    <Pin
                      size={16}
                      className={`transition-colors duration-300 ${isSelected ? "text-white fill-white" : "text-gray-700"
                        }`}
                    />
                  </button>
                )}

              </div>
            );
          })}
          <div ref={observerTarget} className="flex-shrink-0 w-8 h-[120px] flex items-center justify-center">
            {category.isLoading && <div className="w-5 h-5 border-2 border-gray-300 border-t-[#54738C] rounded-full animate-spin"></div>}
          </div>
          <div className="flex-shrink-0 w-4" />
        </div>
      </div>
    </div>
  );
}

// ... (Rest of component)


function MarketplaceListingContent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const styleParam = searchParams.get('style');
  const userId = useSelector((state: any) => state.auth?.userId);

  // States
  const [mode, setMode] = useState<MarketplaceMode>('NONE');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  // 세션 스토리지에서 상태 불러오기 (브라우저 종료 시 초기화됨)
  const loadFromStorage = (): Category[] | null => {
    try {
      const stored = sessionStorage.getItem('marketplace_categories');
      if (!stored) return null;

      const parsed = JSON.parse(stored);
      // Set 복원
      return parsed.map((cat: any) => ({
        ...cat,
        pinnedProductIds: cat.pinnedProductIds ? new Set(cat.pinnedProductIds) : undefined,
        // 새로고침/재진입 시 아이템 리스트는 초기화하여 최신 데이터 fetch 유도
        items: [],
        page: 0,
        hasMore: true,
        isLoading: false
      }));
    } catch (e) {
      console.error("Failed to load persistence", e);
      return null;
    }
  };

  const [categories, setCategories] = useState<Category[]>(() => loadFromStorage() || INITIAL_CATEGORIES);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [apiCategories, setApiCategories] = useState<CategoryResponse[] | null>(null);
  const [apiStyles, setApiStyles] = useState<StyleOrBodyTypeResponse[]>([]);

  // Mode Logic
  const toggleMode = (targetMode: MarketplaceMode) => {
    if (mode === targetMode) {
      setMode('NONE');
      setSelectedItems(new Set());
    } else {
      setMode(targetMode);
      setSelectedItems(new Set());
    }
  };

  const handleExitMode = () => {
    setMode('NONE');
    setSelectedItems(new Set());
  };

  const handleItemClick = (productId: string) => {
    if (mode === 'NONE') {
      navigate(`/product/${productId}`);
      return;
    }

    setSelectedItems(prev => {
      const next = new Set(prev);
      if (mode === 'AI_RECOMMEND') {
        // AI 추천 모드: 1개만 선택 (Radio 방식 + Toggle 해제)
        if (next.has(productId)) {
          next.clear(); // 이미 선택된 거 누르면 해제
        } else {
          next.clear();
          next.add(productId);
        }
      } else {
        // 가상 피팅 모드: 다중 선택 (Toggle 방식)
        if (next.has(productId)) {
          next.delete(productId);
        } else {
          next.add(productId);
        }
      }
      return next;
    });
  };

  const handleExecuteAction = () => {
    if (mode === 'AI_RECOMMEND') {
      if (selectedItems.size !== 1) return;
      alert("선택하신 아이템을 기반으로 AI 추천 조합을 생성합니다...");
      // TODO: Implement AI Action
    } else if (mode === 'VIRTUAL_FITTING') {
      if (selectedItems.size === 0) return;
      const params = new URLSearchParams();
      // Map selected items to category types
      selectedItems.forEach(pid => {
        for (const cat of categories) {
          if (cat.items.find(i => i.id === pid)) {
            if (cat.name === '상의') params.set('topId', pid);
            else if (cat.name === '바지') params.set('bottomId', pid);
            else if (cat.name === '원피스/스커트') params.set('onepieceId', pid);
            else if (cat.name === '신발') params.set('shoesId', pid);
            else if (cat.name === '소품' || cat.name === '모자') params.set('accId', pid);
            else if (cat.name === '가방') params.set('bagId', pid);
            else if (cat.name === '아우터') params.set('outerId', pid);
            break;
          }
        }
      });
      navigate(`/virtual-fitting?${params.toString()}`);
    }
  };

  // 페이지 진입 시 초기화 및 URL 스타일 파라미터 적용
  useEffect(() => {
    setCategories(prev => prev.map(cat => ({
      ...cat,
      filters: styleParam ? { ...cat.filters, styles: [styleParam] } : cat.filters
    })));
  }, [styleParam]);


  // 카테고리 상태 변경 시 세션 스토리지 저장
  useEffect(() => {
    const toStore = categories.map(cat => ({
      ...cat,
      pinnedProductIds: cat.pinnedProductIds ? Array.from(cat.pinnedProductIds) : undefined
    }));
    sessionStorage.setItem('marketplace_categories', JSON.stringify(toStore));
  }, [categories]);

  // 로그아웃 시 (userId가 없어지면) 스토리지 초기화
  useEffect(() => {
    if (!userId) {
      sessionStorage.removeItem('marketplace_categories');
      // 필요하다면 여기서 카테고리 상태를 초기화할 수도 있음 (하지만 보통 리다이렉트됨)
    }
  }, [userId]);

  const moveCategory = useCallback((dragIndex: number, hoverIndex: number) => {
    setCategories((prevCategories) => {
      const newCategories = [...prevCategories];
      const draggedItem = newCategories[dragIndex];
      newCategories.splice(dragIndex, 1);
      newCategories.splice(hoverIndex, 0, draggedItem);
      return newCategories;
    });
  }, []);

  const removeCategory = (id: string) => {
    setCategories(categories.filter((cat) => cat.id !== id));
  };


  useEffect(() => {
    let mounted = true;
    const fetchCats = async () => {
      try {
        const [res, styleRes] = await Promise.all([
          getCategoriesApi(),
          getStylesApi()
        ]);

        if (!mounted) return;

        if (styleRes) {
          setApiStyles(styleRes);
        }

        if (res) {
          console.log('[MarketplaceListing DEBUG] getCategoriesApi result:', res);
          setApiCategories(res);
        }

        // 세션 스토리지에 저장된 데이터가 없으면 초기값 세팅 (있으면 그것 사용)
        if (!sessionStorage.getItem('marketplace_categories')) {
          const initialFromApi = (res ?? []).slice(0, 3).map((c) => ({
            id: `cat_api_${c.id}`,
            name: c.name,
            items: [],
            filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE', searchQuery: '' },
            page: 0,
            hasMore: true,
            isLoading: false,
          } as Category));

          if (initialFromApi.length) {
            setCategories(initialFromApi);
          }
        }

      } catch (err) {
        // API 실패 시 기존 값 유지
        console.error("Failed to load categories", err);
      }
    };
    fetchCats();
    return () => { mounted = false; };
  }, []);

  // Fetch Logic
  const fetchCategoryItems = async (category: Category, pageToFetch: number): Promise<{ items: any[], hasMore: boolean }> => {
    // 안전한 매칭 (Major Category)
    // apiCategories가 null일 수 있으므로 ?. 사용
    const apiCat = apiCategories?.find(c => c.name === category.name);
    // API 데이터가 있으면 그 ID 사용
    const majorCategoryId = apiCat?.id;

    // 만약 매칭되는 카테고리 ID를 못 찾았다면 (API 데이터 문제 or 이름 불일치) -> 비정상, fetch 중단하거나 전체조회?
    // 여기서는 안전하게 빈 배열 반환하여 엉뚱한 데이터 노출 방지
    // FIXED: apiCategories가 아직 로드되지 않았을 때 hasMore를 false로 설정하면 영원히 로딩되지 않음.
    // 따라서 apiCategories가 없으면 (로딩 중이면) items=[], hasMore=true로 유지하거나, 아예 호출되지 않아야 함.
    // 여기서는 hasMore=true를 유지하여 재시도 기회를 줌.
    if (majorCategoryId === undefined && !category.filters.myClosetOnly) {
      if (!apiCategories || apiCategories.length === 0) {
        // 아직 API 카테고리가 로드되지 않음 -> 나중에 다시 시도해야 하므로 hasMore = true 유지
        return { items: [], hasMore: true };
      }
      return { items: [], hasMore: false };
    }

    const limit = 20;

    try {
      let fetched: any[] = [];
      let hasMore = false;

      // 1. My Closet Mode
      if (category.filters.myClosetOnly) {
        if (!userId) return { items: [], hasMore: false };

        const params: any = { page: pageToFetch, size: limit };
        // NOTE: MyClothes API generally uses 'category' param for filtering by IDs
        // If subCategory exists, we use that ID. If not, we use MajorCategory ID (if API supports).
        // Since getMyClothesApi is usually flat list, filtering might need specific handling.
        // But assuming consistent logic with searchPublic:

        let targetIds: number[] = [];

        if (category.filters.subCategory) {
          // FIND SUB ID
          const sub = apiCat?.children?.find(c => c.name === category.filters.subCategory);
          if (sub) targetIds = [sub.id];
        } else if (apiCat) {
          // If no specific sub-category is selected, we must include the Major Category ID AND all its children IDs
          // because the backend repository 'findAllByOwner_UserIdAndCategory_CategoryIdIn' checks for exact ID matches.
          targetIds = [apiCat.id];
          if (apiCat.children && apiCat.children.length > 0) {
            targetIds.push(...apiCat.children.map(c => c.id));
          }
        } else if (majorCategoryId !== undefined) {
          targetIds = [majorCategoryId];
        }

        if (targetIds.length > 0) {
          params.category = targetIds;
        }

        console.log('[DEBUG] Calling getMyClothesApi with:', { userId, params });
        const myRes = await getMyClothesApi(Number(userId), params);
        console.log('[DEBUG] MyClothesApi Response:', myRes);

        fetched = (myRes.items || []).map((it: any) => ({
          id: String(it.clothesId),
          thumnail: it.imageUrl,
          productName: it.productName ?? '',
          price: it.purchasePrice ?? undefined,
          subCategory: it.category?.subCategory,
          styles: it.style
        }));
        hasMore = myRes.currentPage < myRes.totalPages;

      } else {
        // 2. Public Search Mode
        const params: any = {
          page: pageToFetch,
          limit: limit,
        };

        // Determine Sort & Price Order
        // 'LATEST' | 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC'
        if (category.filters.sort === 'LATEST') {
          params.sort = 'LATEST';
        } else if (category.filters.sort === 'POPULAR') {
          params.sort = 'POPULAR';
        } else if (category.filters.sort === 'PRICE_ASC') {
          // Sort is technically still needed if backend requires it, or maybe just priceOrder
          // Controller default is LATEST, so we might need to send something else or rely on priceOrder
          params.sort = 'LATEST'; // Default sort
          params.priceBasis = category.filters.priceBasis;
          params.priceOrder = 'ASC';
        } else if (category.filters.sort === 'PRICE_DESC') {
          params.sort = 'LATEST';
          params.priceBasis = category.filters.priceBasis;
          params.priceOrder = 'DESC';
        }

        // Map Styles: string[] -> number[]
        if (category.filters.styles.length > 0) {
          const mappedStyleIds = category.filters.styles
            .map(sName => apiStyles.find(as => as.name === sName)?.id)
            .filter((id): id is number => id !== undefined);

          if (mappedStyleIds.length > 0) {
            params.styleIds = mappedStyleIds;
          }
        }

        if (category.filters.minPrice !== undefined) {
          params.minPrice = category.filters.minPrice;
          // Ensure priceBasis is sent if filtering by price, though sort logic adds it
          if (!params.priceBasis) params.priceBasis = category.filters.priceBasis;
        }
        if (category.filters.maxPrice !== undefined) {
          params.maxPrice = category.filters.maxPrice;
          if (!params.priceBasis) params.priceBasis = category.filters.priceBasis;
        }

        // Search Query
        if (category.filters.searchQuery) {
          params.keyword = category.filters.searchQuery;
        }

        const selectedSubName = category.filters.subCategory;
        if (selectedSubName) {
          const subCatObj = apiCat?.children?.find(c => c.name === selectedSubName);
          if (subCatObj) {
            params.subCategory = subCatObj.id; // Send single Integer ID
          }
        } else {
          // If no sub-category selected, send majorCategory ID
          if (majorCategoryId !== undefined) {
            params.majorCategory = majorCategoryId;
          }
        }

        const pubRes = await searchPublicClothesApi(params);

        fetched = (pubRes.items || []).map((it: any) => ({
          id: String(it.clothesId),
          thumnail: it.imageUrl,
          productName: it.productName ?? '',
          price: it.price ?? undefined,
          // Backend DTO structure adjustment: it.category.name is the subCategory name
          subCategory: it.category?.name ?? it.category?.subCategory,
          styles: it.styles ?? []
        }));
        hasMore = pubRes.currentPage < pubRes.totalPages;
      }
      return { items: fetched, hasMore };
    } catch (e) {
      console.error("Failed to fetch items", e);
      return { items: [], hasMore: false };
    }
  }

  const loadMoreItems = useCallback(async (categoryId: string) => {
    setCategories(prev => {
      const target = prev.find(c => c.id === categoryId);
      if (target?.isLoading) return prev;
      return prev.map(cat =>
        cat.id === categoryId ? { ...cat, isLoading: true } : cat
      );
    });

    const targetCat = categories.find(c => c.id === categoryId);
    if (!targetCat) return;

    // FIX: If items are empty, we must fetch page 0 (initial load).
    // Previously, initialized page=0 so page+1=1, skipping page 0.
    const nextPage = targetCat.items.length === 0 ? 0 : targetCat.page + 1;

    const { items, hasMore } = await fetchCategoryItems(targetCat, nextPage);

    setCategories(prev => prev.map(cat => {
      if (cat.id !== categoryId) return cat;

      let validItems = items;
      // Client-side filtering is safer to REMOVE for 'subCategory' if query handles it efficiently,
      // BUT keeping it for 'styles' is fine.
      // Assuming API handles SubCategory strictly now, we don't strictly *need* client filter for it.
      // But keeping it double-safe is okay, OR removing it to trust API.
      // User asked for "backend logic alignment", so let's trust backend params mostly.

      const newItems = [...cat.items, ...validItems];
      const uniqueItems = Array.from(new Map(newItems.map(item => [item.id, item])).values());

      return {
        ...cat,
        items: uniqueItems,
        page: nextPage,
        hasMore: hasMore,
        isLoading: false
      };
    }));
  }, [categories, apiCategories, userId]);

  const updateCategoryFilters = (id: string, filters: CategoryFilters) => {
    // Reset page=0 and items=[] to trigger refetch with new filters
    // Also reset isLoading to ensure we don't get stuck
    setCategories(prevCategories => prevCategories.map(cat =>
      cat.id !== id ? cat : { ...cat, filters, page: 0, items: [], hasMore: true, isLoading: false }
    ));
  };

  const addCategoryWithSelection = (majorCategory: string) => {
    // TOGGLE Logic
    const existingIndex = categories.findIndex(cat => cat.name === majorCategory);
    if (existingIndex !== -1) {
      removeCategory(categories[existingIndex].id);
      return;
    }

    const newCat: Category = {
      id: `cat${Date.now()}`,
      name: majorCategory,
      items: [],
      filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE', searchQuery: '' },
      page: 0,
      hasMore: true,
      isLoading: false
    };

    // Note: No longer relying on __subCategories internal property,
    // we derive it in render for freshness.
    setCategories([...categories, newCat]);
  };

  const toggleProductPin = (categoryId: string, productId: string) => {
    setCategories(prev => prev.map(cat => {
      if (cat.id !== categoryId) return cat;
      const newPinned = new Set(cat.pinnedProductIds || []);
      if (newPinned.has(productId)) newPinned.delete(productId);
      else newPinned.add(productId);
      return { ...cat, pinnedProductIds: newPinned };
    }));
  };

  const renderStickyHeader = () => {
    const isModeActive = mode !== 'NONE';

    // Status Bar Props
    const count = selectedItems.size;
    const isRefit = mode === 'AI_RECOMMEND';
    const isValid = isRefit ? count === 1 : count > 0;
    const title = mode === 'VIRTUAL_FITTING' ? '가상 피팅 모드' : 'AI 추천 모드';
    const countText = mode === 'VIRTUAL_FITTING' ? `${count}개 선택됨` : `${count}/1 선택됨`;
    const actionText = mode === 'VIRTUAL_FITTING' ? '가상 피팅 시작' : 'AI 추천 실행';
    const actionIcon = mode === 'VIRTUAL_FITTING' ? <Shirt size={16} /> : <Sparkles size={16} />;

    return (
      <div className="sticky top-[60px] z-30 h-[62px] w-full bg-white relative">
        {/* 1. Mode Toggles (Default State) */}
        <div
          className={`absolute inset-0 px-4 flex items-center justify-between border-b border-gray-100 transition-all duration-300 ${isModeActive ? 'opacity-0 pointer-events-none transform translate-y-2' : 'opacity-100 transform translate-y-0'
            }`}
        >
          <div className="flex flex-col">
            <h2 className="text-sm font-bold text-gray-800">마켓플레이스</h2>
            <p className="text-[10px] text-gray-500">원하는 스타일을 찾아보세요</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => toggleMode('AI_RECOMMEND')}
              className="h-9 px-3.5 rounded-lg shadow-md shadow-[#54738C]/20 hover:shadow-lg hover:shadow-[#54738C]/30 bg-[#54738C] hover:bg-[#45617a] flex items-center gap-1.5 transition-all active:scale-95 text-white"
            >
              <Sparkles size={14} className="text-white" />
              <span className="text-xs font-semibold">AI 추천</span>
            </button>
            <button
              onClick={() => toggleMode('VIRTUAL_FITTING')}
              className="h-9 px-3.5 rounded-lg shadow-md shadow-[#54738C]/20 hover:shadow-lg hover:shadow-[#54738C]/30 bg-[#54738C] hover:bg-[#45617a] flex items-center gap-1.5 transition-all active:scale-95 text-white"
            >
              <Shirt size={14} className="text-white" />
              <span className="text-xs font-semibold">가상 피팅</span>
            </button>
          </div>
        </div>

        {/* 2. Status Bar (Active State) */}
        <div
          className={`absolute inset-0 bg-[#2F3541] text-white px-4 flex items-center justify-between shadow-md transition-all duration-300 ${isModeActive ? 'opacity-100 transform translate-y-0 pointer-events-auto' : 'opacity-0 transform -translate-y-2 pointer-events-none'
            }`}
        >
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-white">{title}</span>
            <span className="text-xs text-[#C7CDD6]">· {countText}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExitMode}
              className="p-2 text-[#C7CDD6] hover:text-white transition-colors text-xs"
            >
              취소
            </button>
            <button
              onClick={handleExecuteAction}
              disabled={!isValid}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all ${isValid
                ? 'bg-white text-[#2F3541] hover:bg-gray-100 shadow-lg scale-105'
                : 'bg-white/10 text-white/40 cursor-not-allowed'
                }`}
            >
              {actionIcon}
              {actionText}
            </button>
          </div>
        </div>
      </div>
    );
  };




  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20 relative">
      <Header title="RE:FIT" showLogo={true} />

      <div className="pt-[60px]">
        {/* Unified Sticky Header */}
        {renderStickyHeader()}

        <div className="pt-2">
          {categories.map((category, index) => (
            <div key={category.id} className="mb-4">
              <DraggableCategory
                key={category.id}
                index={index}
                category={category}
                subCategories={apiCategories?.find(c => c.name === category.name)?.children?.map(c => c.name) || []}
                moveCategory={moveCategory}
                removeCategory={removeCategory}
                updateCategoryFilters={updateCategoryFilters}
                toggleProductPin={toggleProductPin}
                loadMoreItems={loadMoreItems}
                apiCategories={apiCategories ?? undefined}
                apiStyles={apiStyles}
                mode={mode}
                selectedItems={selectedItems}
                onItemClick={handleItemClick}
              />
            </div>
          ))}

          <div className="px-4 pb-8">
            <button
              onClick={() => setShowAddCategoryModal(true)}
              className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 text-sm flex items-center justify-center gap-2 hover:bg-[#F4F7F8] transition-colors"
            >
              <Plus size={18} /> 대분류 추가하기
            </button>
          </div>
        </div>
      </div>

      <BottomNav />
      {/* Floating Chat Button */}
      <FloatingChatButton />


      {showAddCategoryModal && (
        <div onClick={() => setShowAddCategoryModal(false)} className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-md rounded-t-2xl p-6 pb-8 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#11181c]">대분류 선택</h3>
              <button onClick={() => setShowAddCategoryModal(false)}>
                <X size={24} className="text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto">
              {(apiCategories || []).map(c => c.name).map(category => {
                const isSelected = categories.some(c => c.name === category);
                return (
                  <button
                    key={category}
                    onClick={() => addCategoryWithSelection(category)}
                    className={`px-4 py-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-between border ${isSelected
                      ? 'bg-[#54738C]/10 border-[#54738C] text-[#54738C]'
                      : 'bg-[#F4F7F8] border-transparent hover:bg-gray-200 text-gray-700'
                      }`}
                  >
                    {category}
                    {isSelected && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes slide-up {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}

export default function MarketplaceListing() {
  // 모바일/데스크톱 모두 TouchBackend(enableMouseEvents: true)를 사용하여 동작 통일
  // TouchBackend는 touch-action: none 설정과 함께 모바일에서 안정적으로 동작하며,
  // enableMouseEvents: true 옵션으로 데스크톱 마우스 드래그도 지원합니다.
  const backend = TouchBackend;
  const options = {
    enableMouseEvents: true,
    delayTouchStart: 200, // 모바일 롱프레스 (200ms) 후 드래그 시작 (스크롤 충돌 방지)
  };

  return (
    <DndProvider backend={backend} options={options}>
      <MarketplaceListingContent />
      <CustomDragLayer />
    </DndProvider>
  );
}