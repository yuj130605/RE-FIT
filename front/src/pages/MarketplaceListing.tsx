import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Search, Plus, X, GripVertical, Filter, Pin, Sparkles, Check, ChevronDown, ChevronUp, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import FloatingChatButton from "@/components/FloatingChatButton";
import { useSelector } from 'react-redux';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';

import { getCategoriesApi, getStylesApi } from '@/api/metadata';
import { searchPublicClothesApi, getMyClothesApi } from '@/api/clothes';
import type { CategoryResponse, StyleOrBodyTypeResponse } from '@/types/metadata';

interface CategoryFilters {
  styles: string[];
  subCategory: string;
  minPrice?: number;
  maxPrice?: number;
  priceBasis: 'PRICE' | 'BID'; // PRICE: 판매가, BID: 입찰가
  sort: 'LATEST' | 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC'; // 4가지 정렬 옵션
  myClosetOnly: boolean;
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

const MAJOR_CATEGORIES = ['바지', '소품', '아우터', '가방', '상의', '신발', '원피스/스커트'];

const SUB_CATEGORIES: Record<string, string[]> = {
  '바지': ['청바지', '슬랙스', '반바지', '레깅스', '코튼팬츠'],
  '소품': ['모자', '벨트', '시계', '주얼리', '선글라스', '스카프'],
  '아우터': ['코트', '재킷', '패딩', '점퍼', '가디건'],
  '가방': ['숄더백', '크로스', '백팩', '클러치', '에코백'],
  '상의': ['티셔츠', '셔츠', '니트', '후드', '맨투맨'],
  '신발': ['운동화', '구두', '부츠', '샌들', '슬리퍼'],
  '원피스/스커트': ['미니 원피스', '미디 원피스', '맥시 원피스', '투피스', '미니 스커트', '미디 스커트', '롱 스커트'],
};

const STYLES = ['캐주얼', '스트릿', '미니멀', '걸리시', '클래식', '빈티지', '오버핏', '페미닌', '오피스', '스포티', '엘레강스', '베이직'];

const DRAG_TYPE = 'CATEGORY';

const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat1',
    name: '아우터',
    items: [],
    filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE' },
    page: 0,
    hasMore: true,
    isLoading: false,
  },
  {
    id: 'cat2',
    name: '상의',
    items: [],
    filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE' },
    page: 0,
    hasMore: true,
    isLoading: false,
  },
  {
    id: 'cat3',
    name: '바지',
    items: [],
    filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE' },
    page: 0,
    hasMore: true,
    isLoading: false,
  },
];

const SORT_OPTIONS = [
  { value: 'LATEST', label: '최신순' },
  { value: 'POPULAR', label: '인기순' },
  { value: 'PRICE_ASC', label: '가격 낮은순' },
  { value: 'PRICE_DESC', label: '가격 높은순' },
] as const;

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
  isPinningEnabled: boolean;
  hasAnyPinGlobally: boolean;
}



function DraggableCategory({
  category,
  index,
  subCategories,
  moveCategory,
  removeCategory,
  updateCategoryFilters,
  toggleProductPin,
  loadMoreItems,
  apiCategories,
  apiStyles,
  isPinningEnabled,
  hasAnyPinGlobally
}: DraggableCategoryProps) {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const observerTarget = useRef<HTMLDivElement>(null);
  const [showFilters, setShowFilters] = useState(false);

  // UI State for Accordions
  const [isSubCatOpen, setIsSubCatOpen] = useState(false);
  const [isPriceOpen, setIsPriceOpen] = useState(false);

  // Local State for Price Inputs (before apply)
  const [tempMinPrice, setTempMinPrice] = useState<string>(category.filters.minPrice?.toString() ?? '');
  const [tempMaxPrice, setTempMaxPrice] = useState<string>(category.filters.maxPrice?.toString() ?? '');

  const [{ isDragging }, drag, preview] = useDrag({
    type: DRAG_TYPE,
    item: { index },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const [, drop] = useDrop({
    accept: DRAG_TYPE,
    hover: (item: { index: number }, monitor) => {
      if (!ref.current) return;
      const dragIndex = item.index;
      const hoverIndex = index;
      if (dragIndex === hoverIndex) return;
      // ... (drag logic intact)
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

  // Handlers
  const toggleStyle = (style: string) => {
    const newStyles = category.filters.styles.includes(style)
      ? category.filters.styles.filter(s => s !== style)
      : [...category.filters.styles, style];
    updateCategoryFilters(category.id, { ...category.filters, styles: newStyles });
  };

  const toggleMyCloset = () => {
    updateCategoryFilters(category.id, {
      ...category.filters,
      myClosetOnly: !category.filters.myClosetOnly,
    });
  };

  const setSort = (sort: 'LATEST' | 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC') => {
    updateCategoryFilters(category.id, { ...category.filters, sort });
  };

  const setPriceBasis = (priceBasis: 'PRICE' | 'BID') => {
    updateCategoryFilters(category.id, { ...category.filters, priceBasis });
  };

  const updateSubCategory = (sub: string) => {
    const nextSub = category.filters.subCategory === sub ? '' : sub;
    updateCategoryFilters(category.id, { ...category.filters, subCategory: nextSub });
  };

  const applyPriceRange = () => {
    const min = tempMinPrice ? Number(tempMinPrice) : undefined;
    const max = tempMaxPrice ? Number(tempMaxPrice) : undefined;
    if (min !== undefined && max !== undefined && min > max) return; // Invalid
    updateCategoryFilters(category.id, {
      ...category.filters,
      minPrice: min,
      maxPrice: max
    });
  };

  const resetPriceRange = () => {
    setTempMinPrice('');
    setTempMaxPrice('');
    updateCategoryFilters(category.id, {
      ...category.filters,
      minPrice: undefined,
      maxPrice: undefined
    });
  };

  const isPriceInvalid = tempMinPrice && tempMaxPrice && Number(tempMinPrice) > Number(tempMaxPrice);

  return (
    <div ref={ref} className="relative group mb-6" style={{ opacity: isDragging ? 0.5 : 1 }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3 px-4">
        <div className="flex items-center gap-1">
          <div ref={(node) => { drag(node); }} className="cursor-grab active:cursor-grabbing touch-none">
            <GripVertical size={18} className="text-gray-400" />
          </div>
          <h3 className="text-[15px] font-semibold text-[#11181c]">{category.name}</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`transition-colors ${showFilters ? 'text-[#54738C]' : 'text-gray-400 hover:text-[#54738C]'}`}
          >
            <Filter size={18} />
          </button>
          <button onClick={() => removeCategory(category.id)} className="text-gray-400 hover:text-red-500 transition-colors">
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="mb-4 mx-4 space-y-4 bg-[#F4F7F8] p-4 rounded-lg">

          {/* 1. Sort & MyCloset (Top Row) */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1">
              <span className="text-xs font-semibold text-[#11181c] whitespace-nowrap">정렬</span>
              <select
                value={category.filters.sort}
                onChange={(e) => setSort(e.target.value as any)}
                className="bg-white border border-gray-300 text-gray-700 text-xs rounded-lg focus:ring-[#54738C] focus:border-[#54738C] block w-full p-1.5"
              >
                {SORT_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <button
              onClick={toggleMyCloset}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${category.filters.myClosetOnly ? 'bg-[#54738C] text-white' : 'bg-white text-gray-700 border border-gray-300'}`}
            >
              {category.filters.myClosetOnly ? '내 옷장 ON' : '내 옷장 OFF'}
            </button>
          </div>

          {/* 2. Price Range (Accordion) */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <button
              onClick={() => setIsPriceOpen(!isPriceOpen)}
              className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#11181c]">가격 범위</span>
                {(category.filters.minPrice !== undefined || category.filters.maxPrice !== undefined) && (
                  <span className="text-[10px] text-[#54738C] font-medium bg-[#54738C]/10 px-1.5 py-0.5 rounded">적용중</span>
                )}
              </div>
              {isPriceOpen ? <ChevronUp size={14} className="text-gray-500" /> : <ChevronDown size={14} className="text-gray-500" />}
            </button>

            {isPriceOpen && (
              <div className="p-3 border-t border-gray-200 space-y-3">
                {/* Price Basis Selector */}
                <div className="flex bg-[#F4F7F8] p-1 rounded-lg">
                  <button
                    onClick={() => setPriceBasis('PRICE')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${category.filters.priceBasis === 'PRICE'
                      ? 'bg-white text-[#54738C] shadow-sm'
                      : 'text-gray-400 hover:text-gray-600'
                      }`}
                  >
                    판매가
                  </button>
                  <button
                    onClick={() => setPriceBasis('BID')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${category.filters.priceBasis === 'BID'
                      ? 'bg-white text-[#54738C] shadow-sm'
                      : 'text-gray-400 hover:text-gray-600'
                      }`}
                  >
                    입찰가
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <input
                      type="number"
                      placeholder="최소원"
                      value={tempMinPrice}
                      onChange={(e) => setTempMinPrice(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:border-[#54738C] focus:outline-none"
                    />
                  </div>
                  <span className="text-gray-400 text-xs">~</span>
                  <div className="flex-1">
                    <input
                      type="number"
                      placeholder="최대원"
                      value={tempMaxPrice}
                      onChange={(e) => setTempMaxPrice(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:border-[#54738C] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={applyPriceRange}
                    disabled={!!isPriceInvalid}
                    className={`flex-1 py-1.5 rounded text-xs font-medium text-white transition-colors ${isPriceInvalid ? 'bg-gray-300 cursor-not-allowed' : 'bg-[#54738C] hover:bg-[#435c70]'}`}
                  >
                    적용
                  </button>
                  <button
                    onClick={resetPriceRange}
                    className="px-3 py-1.5 rounded text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
                {isPriceInvalid && <p className="text-[10px] text-red-500">최소 가격이 최대 가격보다 큽니다.</p>}
              </div>
            )}
          </div>

          {/* 3. SubCategory (Accordion) */}
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <button
              onClick={() => setIsSubCatOpen(!isSubCatOpen)}
              className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-2 max-w-[80%]">
                <span className="text-xs font-semibold text-[#11181c] shrink-0">카테고리</span>
                <span className="text-xs text-gray-500 truncate">
                  {category.filters.subCategory || '전체'}
                </span>
              </div>
              {isSubCatOpen ? <ChevronUp size={14} className="text-gray-500" /> : <ChevronDown size={14} className="text-gray-500" />}
            </button>

            {isSubCatOpen && (
              <div className="p-3 border-t border-gray-200">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => updateSubCategory('')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${category.filters.subCategory === '' ? 'bg-[#54738C] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                  >
                    전체
                  </button>
                  {subCategories.map((sub: string) => {
                    const isActive = category.filters.subCategory === sub;
                    return (
                      <button
                        key={sub}
                        onClick={() => updateSubCategory(sub)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${isActive ? 'bg-[#54738C] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 4. Filter Style */}
          <div>
            <h4 className="text-xs font-semibold text-[#11181c] mb-2 px-1">스타일</h4>
            <div className="flex flex-wrap gap-2">
              {(apiStyles?.length ? apiStyles : STYLES.map(s => ({ name: s }))).slice(0, 10).map((styleObj) => {
                const style = styleObj.name;
                return (
                  <button
                    key={style}
                    onClick={() => toggleStyle(style)}
                    className={`px-2 py-1 rounded-full text-xs font-medium transition-colors ${category.filters.styles.includes(style) ? 'bg-[#54738C] text-white' : 'bg-white text-gray-700 border border-gray-300'}`}
                  >
                    {style}
                  </button>
                );
              })}
            </div>
          </div>

        </div>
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

        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory px-4 min-h-[120px]">
          {category.items.map((product) => {
            const isPinned = category.pinnedProductIds?.has(product.id);
            return (
              <div key={product.id} className="relative flex-shrink-0 w-[120px] h-[120px] snap-center">
                <div
                  onClick={() => navigate(`/product/${product.id}`)}
                  className="w-full h-full bg-[#F4F7F8] rounded-xl overflow-hidden cursor-pointer"
                >
                  <img src={product.thumnail} alt={product.productName} className="w-full h-full object-cover" />
                </div>
                {(isPinned || (isPinningEnabled && !hasAnyPinGlobally)) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleProductPin(category.id, product.id);
                    }}
                    className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center transition-all shadow-sm ${isPinned ? "bg-[#F57F7A] hover:bg-[#F57F7A]/90" : "bg-white/90 hover:bg-white"}`}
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
      </div>
    </div>
  );
}

// ... (Rest of component)


function MarketplaceListingContent() {
  const [searchParams] = useSearchParams();
  const styleParam = searchParams.get('style');
  const userId = useSelector((state: any) => state.auth?.userId);

  // 로컬 스토리지에서 상태 불러오기
  const loadFromStorage = (): Category[] | null => {
    try {
      const stored = localStorage.getItem('marketplace_categories');
      if (!stored) return null;

      const parsed = JSON.parse(stored);
      // Set 복원
      return parsed.map((cat: any) => ({
        ...cat,
        pinnedProductIds: cat.pinnedProductIds ? new Set(cat.pinnedProductIds) : undefined,
        items: cat.items || [],
        page: cat.page || 0,
        hasMore: cat.hasMore ?? true,
        isLoading: false
      }));
    } catch (e) {
      console.error("Failed to load persistence", e);
      return null;
    }
  };

  const [categories, setCategories] = useState<Category[]>(() => loadFromStorage() || INITIAL_CATEGORIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [apiCategories, setApiCategories] = useState<CategoryResponse[] | null>(null);
  const [apiStyles, setApiStyles] = useState<StyleOrBodyTypeResponse[]>([]);
  const [isPinningEnabled, setIsPinningEnabled] = useState(false);

  // 페이지 진입 시 초기화 및 URL 스타일 파라미터 적용
  useEffect(() => {
    setCategories(prev => prev.map(cat => ({ 
      ...cat, 
      pinnedProductIds: undefined,
      filters: styleParam 
        ? { ...cat.filters, styles: [styleParam] } 
        : cat.filters
    })));
    setIsPinningEnabled(false);
  }, [styleParam]);


  // 카테고리 상태 변경 시 로컬 스토리지 저장
  useEffect(() => {
    const toStore = categories.map(cat => ({
      ...cat,
      pinnedProductIds: cat.pinnedProductIds ? Array.from(cat.pinnedProductIds) : undefined
    }));
    localStorage.setItem('marketplace_categories', JSON.stringify(toStore));
  }, [categories]);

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

        // 로컬 스토리지에 저장된 데이터가 없으면 초기값 세팅 (있으면 그것 사용)
        if (!localStorage.getItem('marketplace_categories')) {
          const initialFromApi = (res ?? []).slice(0, 3).map((c) => ({
            id: `cat_api_${c.id}`,
            name: c.name,
            items: [],
            filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE' },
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
    // Fallback Map: API 로딩 지연/실패 시 사용
    const FALLBACK_IDS: Record<string, number> = {
      '가방': 1, '바지': 2, '상의': 3, '소품': 4, '신발': 5, '아우터': 6, '원피스/스커트': 7
    };

    // 안전한 매칭 (Major Category)
    // apiCategories가 null일 수 있으므로 ?. 사용
    const apiCat = apiCategories?.find(c => c.name === category.name);
    // API 데이터가 있으면 그 ID 사용, 없으면 Fallback ID 사용
    const majorCategoryId = apiCat?.id ?? FALLBACK_IDS[category.name];

    // 만약 매칭되는 카테고리 ID를 못 찾았다면 (API 데이터 문제 or 이름 불일치) -> 비정상, fetch 중단하거나 전체조회?
    // 여기서는 안전하게 빈 배열 반환하여 엉뚱한 데이터 노출 방지
    if (majorCategoryId === undefined && !category.filters.myClosetOnly) {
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
      filters: { styles: [], subCategory: '', sort: 'LATEST', myClosetOnly: false, priceBasis: 'PRICE' },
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
      // 스타일 탭 전체에서 이미 핀이 한 개라도 꽂혀 있는지 확인
      const hasAnyPinGlobally = prevCategories.some(cat => cat.pinnedProductIds && cat.pinnedProductIds.size > 0);

      return prevCategories.map(cat => {
        if (cat.id !== categoryId) return cat;

        const isPinned = cat.pinnedProductIds?.has(productId);
        const newPinnedSet = new Set(cat.pinnedProductIds || []);

        if (isPinned) {
          // 이미 핀이 꽂혀 있는 경우, 해제는 언제나 가능합니다.
          newPinnedSet.delete(productId);
        } else {
          // 새로운 핀을 꽂으려 할 때 이미 다른 핀이 어딘가에(현재 카테고리 포함) 있으면 차단합니다.
          if (hasAnyPinGlobally) {
            // alert("핀은 한 번에 한 개만 꽂을 수 있습니다. 다른 핀을 꽂으려면 기존 핀을 해제해주세요.");
            return cat;
          }
          newPinnedSet.add(productId);
        }

        return { ...cat, pinnedProductIds: newPinnedSet.size > 0 ? newPinnedSet : undefined };
      });
    });
  };

  const hasPinnedItem = categories.some(cat => cat.pinnedProductIds && cat.pinnedProductIds.size > 0);
  const showAIButton = isPinningEnabled || hasPinnedItem;

  const handleMainButtonClick = async () => {
    if (!showAIButton) {
      setIsPinningEnabled(true);
      return;
    }

    if (!hasPinnedItem) {
      alert("추천받고 싶은 아이템의 '핀' 아이콘을 눌러주세요!");
      return;
    }

    // AI recommendation logic (placeholder)
    alert("선택하신 아이템을 기반으로 AI 추천 조합을 생성합니다...");
  };

  const handleResetPinning = () => {
    setCategories(prev => prev.map(cat => ({ 
      ...cat, 
      pinnedProductIds: undefined,
      filters: { ...cat.filters, styles: [] } // 스타일 필터도 함께 초기화
    })));
    setIsPinningEnabled(false);
  };




  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20 relative">
      <Header title="RE:FIT" showLogo={true} />

      <div className="pt-[60px]">
        <div className="sticky top-[60px] z-20 bg-white/95 backdrop-blur-sm px-4 pt-4 pb-2 flex items-center gap-2 border-b border-gray-100 transition-all">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="상품명으로 검색"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#F4F7F8] border border-transparent rounded-lg py-2.5 pl-9 pr-4 text-sm focus:outline-none focus:border-[#54738C] transition-colors"
            />
          </div>
          <button
            onClick={handleMainButtonClick}
            className={`h-10 px-4 rounded-lg shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 flex-shrink-0 text-white ${
              showAIButton 
                ? "bg-gradient-to-br from-[#2281B9] to-[#1a6591]" 
                : "bg-gray-800"
            }`}
            title={showAIButton ? "AI 조합 추천" : "상품 고정하기"}
          >
            {showAIButton ? <Sparkles size={18} /> : <Pin size={18} />}
            <span className="text-sm font-medium">
              {showAIButton ? "AI 추천" : "핀 꽂기"}
            </span>
          </button>

          {showAIButton && (
            <button
              onClick={handleResetPinning}
              className="h-10 w-10 flex items-center justify-center bg-gray-100 text-gray-500 rounded-lg hover:bg-gray-200 transition-colors flex-shrink-0"
              title="초기화"
            >
              <RotateCcw size={18} />
            </button>
          )}
        </div>

        <div className="pt-4">
          {categories.map((category, index) => {
            // Derive subCategories from API for this category
            const apiCat = apiCategories?.find(c => c.name === category.name);
            const subCats = apiCat?.children?.map(child => child.name) || (SUB_CATEGORIES[category.name] || []);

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
                  isPinningEnabled={isPinningEnabled}
                  hasAnyPinGlobally={hasPinnedItem}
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
            {/* Floating Chat Button */}
            <FloatingChatButton />


      {showAddCategoryModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl p-6 pb-8 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#11181c]">대분류 선택</h3>
              <button onClick={() => setShowAddCategoryModal(false)}>
                <X size={24} className="text-gray-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto">
              {(apiCategories ? apiCategories.map(c => c.name) : MAJOR_CATEGORIES).map(category => {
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
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}

export default function MarketplaceListing() {
  return (
    <DndProvider backend={HTML5Backend}>
      <MarketplaceListingContent />
    </DndProvider>
  );
}