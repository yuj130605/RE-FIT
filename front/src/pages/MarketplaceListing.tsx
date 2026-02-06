import CategoryFilter from "@/components/CategoryFilter";
import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Plus, X, GripVertical, Filter, Pin, Check, ChevronLeft, ChevronRight, Sparkles, Shirt, RotateCcw } from 'lucide-react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { getEmptyImage } from 'react-dnd-html5-backend';
import { TouchBackend } from 'react-dnd-touch-backend';
import { CustomDragLayer } from '@/components/MarketplaceDragLayer';
import FloatingChatButton from "@/components/FloatingChatButton";
import { useSelector } from 'react-redux';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import ClothesDetail from './ClothesDetail';


// AI 추천 관련 import
import { useAiRecommendController } from '@/hooks/useAiRecommendController';
import { AiRecommendResultSheet } from '@/components/ai-recommend/AiRecommendResultSheet';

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
  searchQuery?: string;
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

  currentMode?: MarketplaceMode;
  onDetail?: (productId: string) => void;
}



function DraggableCategory({
  category,
  index,
  subCategories,
  moveCategory,
  removeCategory,
  updateCategoryFilters,
  // New props


  loadMoreItems,
  apiCategories,
  apiStyles,
  currentMode = 'NONE',
  toggleProductPin,
  onDetail,
}: DraggableCategoryProps) {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const observerTarget = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null); // 가로 스크롤 컨테이너 ref
  const prevFirstIdRef = useRef<string | undefined>(undefined); // 첫 번째 아이템 ID 추적용
  const [showFilters, setShowFilters] = useState(false);

  // 첫 번째 아이템이 변경(예: 새 상품 등록 후 갱신)되면 스크롤을 맨 앞으로 초기화
  useEffect(() => {
    const firstId = category.items[0]?.id;
    if (prevFirstIdRef.current !== undefined && firstId !== prevFirstIdRef.current) {
      scrollContainerRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
    }
    prevFirstIdRef.current = firstId;
  }, [category.items]);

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
      >
        <div className="flex items-center gap-1">
          <div className="text-gray-400 pointer-events-none">
            <GripVertical size={18} />
          </div>
          <h3 className="text-[15px] font-semibold text-[#11181c] pointer-events-none">{category.name}</h3>

          {/* X (Close) Icon - Moved here */}
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              removeCategory(category.id);
            }}
            className="ml-2 text-gray-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-gray-200"
            title="카테고리 삭제"
          >
            <X size={16} />
          </button>

          {/* 드래그 안내 문구 */}
          <span className="text-[11px] text-gray-400 ml-1.5 font-medium pointer-events-none select-none">
            드래그하여 순서 변경
          </span>
        </div>

        {/* Filter Icon - Adjusted position */}
        <div>
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setShowFilters(!showFilters);
            }}
            className={`transition-colors p-1 rounded-full hover:bg-gray-200 ${showFilters ? 'text-[#54738C]' : 'text-gray-400 hover:text-[#54738C]'}`}
            title="필터 설정"
          >
            <Filter size={18} />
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
          showSearch={true}
          showPrice={true}
          renderSourceSelector={(filters, onUpdate) => (
            <div className="flex items-center justify-between w-full">
              <span className="text-sm font-bold text-gray-800">내 옷장만 보기</span>
              <button
                onClick={() => onUpdate({ myClosetOnly: !filters.myClosetOnly })}
                className={`
                        relative w-12 h-7 rounded-full transition-colors duration-300 ease-in-out focus:outline-none ring-1 ring-black/5
                        ${filters.myClosetOnly ? 'bg-[#54738C]' : 'bg-gray-200'}
                    `}
              >
                <span
                  className={`
                            absolute top-[3px] left-[3px] w-[22px] h-[22px] bg-white rounded-full shadow-sm transform transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]
                            ${filters.myClosetOnly ? 'translate-x-[20px]' : 'translate-x-0'}
                        `}
                />
              </button>
            </div>
          )}
          onClose={() => setShowFilters(false)}
        />
      )}

      {/* Product List */}
      <div className="relative group/list">
        {/* Left Scroll Button */}
        <button
          onClick={() => {
            scrollContainerRef.current?.scrollBy({ left: -200, behavior: 'smooth' });
          }}
          className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow-md z-10 opacity-0 group-hover/list:opacity-100 transition-opacity disabled:opacity-0"
        >
          <ChevronLeft size={20} className="text-gray-700" />
        </button>

        {/* Right Scroll Button */}
        <button
          onClick={() => {
            scrollContainerRef.current?.scrollBy({ left: 200, behavior: 'smooth' });
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center shadow-md z-10 opacity-0 group-hover/list:opacity-100 transition-opacity"
        >
          <ChevronRight size={20} className="text-gray-700" />
        </button>

        {/* Empty State */}
        {category.items.length === 0 && !category.isLoading && !category.hasMore ? (
          <div className="flex items-center justify-center min-h-[130px] text-gray-400 text-sm px-4">
            해당 옷이 없습니다
          </div>
        ) : (
          /* 테두리 잘림 방지를 위해 padding 추가 */
          <div
            ref={scrollContainerRef}
            className="flex gap-3 overflow-x-auto py-2 pb-3 scrollbar-hide snap-x snap-mandatory px-4 min-h-[130px]"
          >
            {category.items.map((product) => {
              const isPinned = category.pinnedProductIds?.has(product.id);
              return (
                <div key={product.id} className="relative flex-shrink-0 w-[120px] snap-center">
                  <div
                    onClick={() => {
                      if (currentMode !== 'NONE') {
                        toggleProductPin(category.id, product.id);
                      } else if (onDetail) {
                        onDetail(product.id);
                      } else {
                        navigate(`/product/${product.id}`);
                      }
                    }}
                    className={`w-[120px] h-[120px] bg-[#F4F7F8] rounded-xl overflow-hidden cursor-pointer transition-all duration-200 ${isPinned
                      ? 'outline outline-2 outline-[#F57F7A] outline-offset-2 animate-card-select'
                      : currentMode !== 'NONE'
                        ? 'hover:scale-[1.02]'
                        : ''
                      }`}
                  >
                    <img src={product.thumnail} alt={product.productName} className="w-full h-full object-cover" />
                  </div>
                  {(isPinned || currentMode !== 'NONE') && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleProductPin(category.id, product.id);
                      }}
                      className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center transition-all shadow-sm ${isPinned ? "bg-[#F57F7A] hover:bg-[#F57F7A]/90 animate-pop-in" : "bg-white/90 hover:bg-white"
                        }`}
                    >
                      <Pin size={14} className={isPinned ? "text-white fill-white" : "text-gray-600"} />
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
        )}
      </div>
    </div>
  );
}

// ... (Rest of component)


function MarketplaceListingContent() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const styleParam = searchParams.get('style');
  const userId = useSelector((state: any) => state.auth?.userId);

  // States


  // 세션 스토리지에서 상태 불러오기 (브라우저 종료 시 초기화됨)
  const loadFromStorage = (): Category[] | null => {
    try {
      const stored = sessionStorage.getItem('marketplace_categories');
      if (!stored) return null;

      const parsed = JSON.parse(stored);
      // Set 복원 및 상태 유지 (items, page 정보 유지)
      return parsed.map((cat: any) => ({
        ...cat,
        pinnedProductIds: cat.pinnedProductIds ? new Set(cat.pinnedProductIds) : undefined,
        isLoading: false // 로딩 상태만 초기화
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
  const [mode, setMode] = useState<MarketplaceMode>('NONE');
  const [toastMessage, setToastMessage] = useState("");
  const [viewingProductId, setViewingProductId] = useState<number | null>(null);

  // AI 추천 컨트롤러
  const {
    state: aiState,
    handleExecuteAiRecommend,
    handleSnapSelect,
    handleCloseModal,
    retryLoadSnaps,
    retryLoadUsed,
    toggleVirtualFittingSelection,
    getSelectedVirtualFittingItems,
    isSelectedInCategory,
  } = useAiRecommendController(userId ? Number(userId) : undefined);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // 페이지 진입 시 초기화 및 URL 스타일 파라미터 적용
  useEffect(() => {
    setCategories(prev => prev.map(cat => {
      // styleParam이 존재하고, 기존 스타일 필터와 다를 경우에만 리셋
      const currentStyle = cat.filters.styles?.[0];
      const isStyleChanged = styleParam && currentStyle !== styleParam;

      if (styleParam) {
        return {
          ...cat,
          pinnedProductIds: undefined,
          filters: { ...cat.filters, styles: [styleParam] },
          // 스타일이 변경되었다면 아이템 리셋, 아니면(뒤로가기 등) 유지
          items: isStyleChanged ? [] : cat.items,
          page: isStyleChanged ? 0 : cat.page,
          hasMore: isStyleChanged ? true : cat.hasMore,
          isLoading: false
        };
      }

      // styleParam이 없는 경우 핀만 해제 (기존 필터/아이템 유지)
      return {
        ...cat,
        pinnedProductIds: undefined
      };
    }));
    setMode('NONE');

    if (styleParam) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('style');
      setSearchParams(nextParams, { replace: true });
    }
  }, [styleParam]);

  // Handle URL persistence for product detail modal
  useEffect(() => {
    const pid = searchParams.get('productId');
    if (pid) {
      setViewingProductId(Number(pid));
    } else {
      setViewingProductId(null);
    }
  }, [searchParams]);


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

  // Revalidation Logic: 캐시된 데이터가 최신인지 확인하고 갱신
  const revalidationRef = useRef(false);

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
        }
        if (category.filters.maxPrice !== undefined) {
          params.maxPrice = category.filters.maxPrice;
        }

        // priceBasis는 가격 필터 또는 가격 정렬이 활성화될 때만 전송
        // 기본 목록에서는 판매가 없는 옷도 표시되어야 함
        const hasPriceFilter = category.filters.minPrice !== undefined || category.filters.maxPrice !== undefined;
        const hasPriceSort = category.filters.sort === 'PRICE_ASC' || category.filters.sort === 'PRICE_DESC';
        if (hasPriceFilter || hasPriceSort) {
          params.priceBasis = category.filters.priceBasis;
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

  // Revalidation Effect: 컴포넌트 마운트 및 API 카테고리 로드 시점에 최신 데이터 확인
  useEffect(() => {
    if (!apiCategories || apiCategories.length === 0 || revalidationRef.current) return;

    // items가 있는 카테고리가 하나라도 있어야 검사 의미 있음
    if (categories.every(c => c.items.length === 0)) return;

    const checkUpdates = async () => {
      revalidationRef.current = true;

      const updates = await Promise.all(categories.map(async (cat) => {
        if (cat.items.length > 0 && !cat.isLoading) {
          try {
            const { items: newItems } = await fetchCategoryItems(cat, 0);
            if (newItems.length > 0) {
              const oldFirstId = String(cat.items[0]?.id);
              const newFirstId = String(newItems[0]?.id);
              if (oldFirstId !== newFirstId) {
                return { id: cat.id, newItems };
              }
            }
          } catch (e) {
            // ignore
          }
        }
        return null;
      }));

      const validUpdates = updates.filter(u => u !== null) as { id: string, newItems: any[] }[];
      if (validUpdates.length > 0) {
        console.log("[MarketplaceListing] Detect stale data, refreshing categories:", validUpdates.map(u => u.id));
        setCategories(prev => prev.map(c => {
          const update = validUpdates.find(u => u.id === c.id);
          if (update) {
            return {
              ...c,
              items: update.newItems,
              page: 0,
              hasMore: true,
              isLoading: false
            };
          }
          return c;
        }));
      }
    };

    checkUpdates();

  }, [apiCategories]);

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

  const resetAllFilters = () => {
    const defaultFilters: CategoryFilters = {
      styles: [],
      subCategory: '',
      sort: 'LATEST',
      myClosetOnly: false,
      priceBasis: 'PRICE',
      searchQuery: '',
    };
    setCategories(prevCategories => prevCategories.map(cat => ({
      ...cat,
      filters: defaultFilters,
      page: 0,
      items: [],
      hasMore: true,
      isLoading: false
    })));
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
    setCategories(prevCategories => {
      if (mode === 'AI_RECOMMEND') {
        // AI 추천 모드: 전체 카테고리에서 1개만 선택 가능
        const currentPinnedInCategory = prevCategories.find(c => c.id === categoryId)?.pinnedProductIds?.has(productId);

        if (currentPinnedInCategory) {
          // 이미 선택된 핀 클릭 시 해제
          return prevCategories.map(cat => ({
            ...cat,
            pinnedProductIds: undefined
          }));
        } else {
          // 다른 핀 선택 시 모든 카테고리의 핀 해제 후 새 핀 설정
          return prevCategories.map(cat => {
            if (cat.id === categoryId) {
              return {
                ...cat,
                pinnedProductIds: new Set([productId])
              };
            }
            return {
              ...cat,
              pinnedProductIds: undefined
            };
          });
        }
      } else {
        // 가상 피팅 모드: 각 카테고리에서 1개씩 선택 가능 (기존 로직 유지)
        return prevCategories.map(cat => {
          if (cat.id !== categoryId) return cat;

          const isPinned = cat.pinnedProductIds?.has(productId);
          const newPinnedSet = new Set<string>();

          if (isPinned) {
            // Toggle off is allowed
          } else {
            // Add new one (others implicitly cleared by starting with empty set)
            newPinnedSet.add(productId);
          }

          return {
            ...cat,
            pinnedProductIds: newPinnedSet.size > 0 ? newPinnedSet : undefined
          };
        });
      }
    });
  };

  const totalPinnedCount = categories.reduce((acc, cat) => acc + (cat.pinnedProductIds?.size || 0), 0);

  const handleAIRecClick = () => {
    if (mode === 'NONE') {
      setMode('AI_RECOMMEND');
      setToastMessage("추천받고 싶은 아이템의 '핀' 아이콘을 눌러주세요!");
    } else if (mode === 'AI_RECOMMEND') {
      setMode('NONE');
      setCategories(prev => prev.map(cat => ({ ...cat, pinnedProductIds: undefined })));
    } else {
      // 가상 피팅 모드에서 AI 추천 모드로 전환
      setCategories(prev => prev.map(cat => ({ ...cat, pinnedProductIds: undefined })));
      setMode('AI_RECOMMEND');
      setToastMessage("추천받고 싶은 아이템의 '핀' 아이콘을 눌러주세요!");
    }
  };

  const handleFittingClick = () => {
    if (mode === 'NONE') {
      setMode('VIRTUAL_FITTING');
    } else if (mode === 'VIRTUAL_FITTING') {
      setMode('NONE');
      setCategories(prev => prev.map(cat => ({ ...cat, pinnedProductIds: undefined })));
    } else {
      // AI 추천 모드에서 가상 피팅 모드로 전환
      setCategories(prev => prev.map(cat => ({ ...cat, pinnedProductIds: undefined })));
      setMode('VIRTUAL_FITTING');
    }
  };

  const executeAIRecommend = async () => {
    if (totalPinnedCount !== 1) {
      setToastMessage("AI 추천은 정확히 1개의 아이템을 선택해야 합니다.");
      return;
    }

    // 선택된 아이템 찾기
    const selectedProduct = categories
      .flatMap(cat =>
        cat.items.filter(item => cat.pinnedProductIds?.has(item.id))
      )[0];

    if (!selectedProduct) {
      setToastMessage("선택된 아이템을 찾을 수 없습니다.");
      return;
    }

    try {
      // AI 컨트롤러로 옷 선택 및 모달 실행
      handleExecuteAiRecommend(Number(selectedProduct.id));
      setToastMessage("AI 추천을 불러오는 중...");
    } catch (error) {
      console.error("AI 추천 실행 실패:", error);
      setToastMessage("AI 추천 실행에 실패했습니다.");
    }
  };

  const executeVirtualFitting = () => {
    if (totalPinnedCount === 0) {
      setToastMessage("최소 1개 이상의 아이템을 선택해주세요.");
      return;
    }

    const params = new URLSearchParams();
    categories.forEach(cat => {
      if (cat.pinnedProductIds) {
        const productId = Array.from(cat.pinnedProductIds)[0];
        if (cat.name === '상의') params.set('topId', productId);
        else if (cat.name === '바지') params.set('bottomId', productId);
        else if (cat.name === '원피스/스커트') params.set('onepieceId', productId);
        else if (cat.name === '신발') params.set('shoesId', productId);
        else if (cat.name === '소품' || cat.name === '모자') params.set('accId', productId);
        else if (cat.name === '가방') params.set('bagId', productId);
        else if (cat.name === '아우터') params.set('outerId', productId);
      }
    });
    navigate(`/virtual-fitting?${params.toString()}`);
  };

  const handleResetMode = () => {
    setCategories(prev => prev.map(cat => ({
      ...cat,
      pinnedProductIds: undefined
    })));
    setMode('NONE');
  };




  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20 relative">
      <Header title="RE:FIT" showLogo={true} />

      <div className="pt-[60px]">
        {/* Mode Slot - AI 추천 모드 바 / 안내 영역이 동일한 슬롯을 공유 */}
        <div className="overflow-hidden transition-all duration-300 ease-out">
          {mode !== 'NONE' ? (
            /* 실행 중심형 모드 바 */
            <div className="bg-[#2F3541] text-white px-4 py-3.5 shadow-md animate-mode-bar-enter">
              <div className="flex items-center justify-between">
                {/* 좌측: 모드 정보 (가로 배치) */}
                <div className="flex items-baseline gap-2">
                  <h3 className="text-sm font-bold text-white">
                    {mode === 'AI_RECOMMEND' ? 'AI 추천 모드' : '가상 피팅 모드'}
                  </h3>
                  <p className="text-[11px] text-[#C7CDD6]">
                    {mode === 'AI_RECOMMEND'
                      ? `${totalPinnedCount}/1 선택됨`
                      : `${totalPinnedCount}개 선택됨`
                    }
                  </p>
                </div>

                {/* 우측: 액션 버튼 */}
                <div className="flex items-center gap-2">
                  {/* 취소 텍스트 버튼 */}
                  <button
                    onClick={handleResetMode}
                    className="px-3 py-1.5 text-xs font-medium text-[#C7CDD6] hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                  >
                    취소
                  </button>

                  {/* 주요 액션 버튼 (Pill 형태) */}
                  {mode === 'AI_RECOMMEND' ? (
                    <button
                      onClick={executeAIRecommend}
                      disabled={totalPinnedCount !== 1}
                      className={`px-5 py-2 rounded-full text-xs font-bold transition-all shadow-lg ${totalPinnedCount === 1
                        ? 'bg-white text-[#2F3541] hover:bg-gray-100 hover:shadow-xl'
                        : 'bg-white/20 text-white/40 cursor-not-allowed'
                        }`}
                    >
                      AI 추천 실행
                    </button>
                  ) : (
                    <button
                      onClick={executeVirtualFitting}
                      disabled={totalPinnedCount === 0}
                      className={`px-5 py-2 rounded-full text-xs font-bold transition-all shadow-lg ${totalPinnedCount > 0
                        ? 'bg-white text-[#2F3541] hover:bg-gray-100 hover:shadow-xl'
                        : 'bg-white/20 text-white/40 cursor-not-allowed'
                        }`}
                    >
                      가상 피팅 시작
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* 일반 탐색 안내 영역 */
            <div className="px-4 pt-4 pb-3">
              {/* 상단: 타이틀 + 초기화 */}
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[15px] font-bold text-gray-900">카테고리별 둘러보기</h2>
                <button
                  onClick={resetAllFilters}
                  className="flex items-center gap-1 px-3 py-2 rounded-full bg-gray-100 text-gray-500 text-xs font-medium active:bg-gray-200 transition-colors"
                >
                  <RotateCcw size={14} />
                  초기화
                </button>
              </div>

              {/* AI 기능 안내 */}
              <div className="flex items-center justify-between bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-600">나만의 스타일 찾아보기</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleAIRecClick}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#54738C] text-white text-xs font-bold transition-all cta-button"
                  >
                    <Sparkles size={14} />
                    AI 추천
                  </button>
                  <button
                    onClick={handleFittingClick}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#54738C] text-white text-xs font-bold transition-all cta-button"
                  >
                    <Shirt size={14} />
                    가상 피팅
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="pt-2">
          {categories.map((category, index) => {
            const apiCat = apiCategories?.find(c => c.name === category.name);
            const subCats = apiCat?.children?.map(child => child.name) || [];

            return (
              <div key={category.id} className="mb-4">
                <DraggableCategory
                  index={index}
                  category={category}
                  subCategories={subCats}
                  moveCategory={moveCategory}
                  removeCategory={removeCategory}
                  updateCategoryFilters={updateCategoryFilters}
                  toggleProductPin={toggleProductPin}
                  loadMoreItems={loadMoreItems}
                  apiCategories={apiCategories ?? undefined}
                  apiStyles={apiStyles}
                  currentMode={mode}
                  onDetail={(id) => {
                    const nextParams = new URLSearchParams(searchParams);
                    nextParams.set('productId', id);
                    setSearchParams(nextParams);
                  }}
                />
              </div>
            );
          })}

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
      <CustomDragLayer />
      {/* Floating Chat Button */}
      <FloatingChatButton />

      {/* Product Detail Modal / Overlay */}
      {viewingProductId && (
        <div className="fixed inset-0 z-[100] bg-white overflow-y-auto">
          <ClothesDetail
            clothesId={viewingProductId}
            onClose={() => {
              const nextParams = new URLSearchParams(searchParams);
              nextParams.delete('productId');
              setSearchParams(nextParams);
            }}
          />
        </div>
      )}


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

      {/* AI 추천 결과 모달 */}
      <AiRecommendResultSheet
        title="AI가 찾은 맞춤 스타일링"
        key={aiState.selectedClothesId || 'ai-sheet'}
        isOpen={aiState.isModalOpen}
        onClose={handleCloseModal}
        snaps={aiState.snapsResponse?.snaps || []}
        selectedSnapId={aiState.selectedSnapId}
        onSnapSelect={handleSnapSelect}
        isLoadingSnaps={aiState.isLoadingSnaps}
        snapsError={aiState.snapsError}
        onRetrySnaps={retryLoadSnaps}
        used={aiState.used}
        isLoadingUsed={aiState.isLoadingUsed}
        usedStatus={aiState.usedStatus}
        usedError={aiState.usedError}
        onRetryUsed={retryLoadUsed}
        onClothesClick={(clothesId) => {
          navigate(`/product/${clothesId}`);
        }}
        onPinClick={(category, clothesId) => {
          toggleVirtualFittingSelection(category, clothesId);
        }}
        isSelected={(category, clothesId) => {
          return isSelectedInCategory(category, clothesId);
        }}
        selectedCount={aiState.selectedByCategory.size}
        onStartVirtualFitting={() => {
          const selectedIds = getSelectedVirtualFittingItems();
          if (selectedIds.length > 0) {
            console.log('[AI] Start Virtual Fitting with items:', selectedIds);

            // 카테고리별로 선택된 아이템을 쿼리 파라미터로 변환
            const params = new URLSearchParams();

            aiState.selectedByCategory.forEach((clothesId, categoryName) => {
              // 카테고리명을 쿼리 파라미터 키로 매핑
              if (categoryName === '상의') params.set('topId', String(clothesId));
              else if (categoryName === '바지') params.set('bottomId', String(clothesId));
              else if (categoryName === '원피스/스커트') params.set('onepieceId', String(clothesId));
              else if (categoryName === '신발') params.set('shoesId', String(clothesId));
              else if (categoryName === '소품' || categoryName === '모자') params.set('accId', String(clothesId));
              else if (categoryName === '가방') params.set('bagId', String(clothesId));
              else if (categoryName === '아우터') params.set('outerId', String(clothesId));
              else {
                console.warn(`[AI] Unknown category for virtual fitting: ${categoryName}`);
              }
            });

            // 가상피팅 페이지로 이동
            navigate(`/virtual-fitting?${params.toString()}`);
          }
        }}
        seedClothesId={aiState.seedClothesId}
      />

      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }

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
        @keyframes slide-down {
          from { transform: translateY(-100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-down {
          animation: slide-down 0.3s ease-out forwards;
        }
        @keyframes pop-in {
          0% { transform: scale(0); }
          50% { transform: scale(1.2); }
          100% { transform: scale(1); }
        }
        .animate-pop-in {
          animation: pop-in 0.3s ease-out forwards;
        }
        .hover\:scale-102:hover {
          transform: scale(1.02);
        }
        
        /* Mode Slot 전환 애니메이션 */
        @keyframes mode-bar-enter {
          from { 
            opacity: 0; 
            transform: translateY(-8px); 
          }
          to { 
            opacity: 1; 
            transform: translateY(0); 
          }
        }
        .animate-mode-bar-enter {
          animation: mode-bar-enter 0.25s ease-out forwards;
        }
        
        @keyframes guide-enter {
          from { 
            opacity: 0; 
          }
          to { 
            opacity: 1; 
          }
        }
        .animate-guide-enter {
          animation: guide-enter 0.25s ease-out forwards;
        }
        
        /* 카드 선택 애니메이션 */
        @keyframes card-select {
          0% { 
            opacity: 0;
            transform: scale(0.98);
          }
          100% { 
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-card-select {
          animation: card-select 0.2s ease-out forwards;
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