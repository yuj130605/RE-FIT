import React, { useState, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Search, Plus, X, GripVertical, Filter, Pin, Sparkles } from 'lucide-react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import FloatingChatButton from '@/components/FloatingChatButton';
// use real APIs instead of mock data
import { getCategoriesApi } from '@/api/metadata';
import { searchPublicClothesApi, getMyClothesApi } from '@/api/clothes';
import type { CategoryResponse } from '@/types/metadata';

interface CategoryFilters {
  styles: string[];
  subCategory: string;
  priceRange: [number, number];
  myClosetOnly: boolean;
}

interface Category {
  id: string;
  name: string;
  items: any[]; // product items from API
  filters: CategoryFilters;
  pinnedProductIds?: Set<string>;
}

// 대분류 옵션
const MAJOR_CATEGORIES = ['아우터', '상의', '하의', '원피스', '가방', '신발', '악세서리'];

// 소분류 옵션 (대분류별)
const SUB_CATEGORIES: Record<string, string[]> = {
  '아우터': ['코트', '재킷', '패딩', '점퍼', '가디건'],
  '상의': ['티셔츠', '셔츠', '니트', '후드', '맨투맨'],
  '하의': ['청바지', '슬랙스', '반바지', '스커트', '레깅스'],
  '원피스': ['미니', '미디', '맥시', '투피스'],
  '가방': ['숄더백', '크로스', '백팩', '클러치'],
  '신발': ['운동화', '구두', '부츠', '샌들', '슬리퍼'],
  '악세서리': ['모자', '벨트', '시계', '주얼리', '선글라스'],
};

// 스타일 옵션
const STYLES = ['캐주얼', '스트릿', '미니멀', '걸리시', '클래식', '빈티지', '오버핏', '페미닌', '오피스', '스포티', '엘레강스', '베이직'];

const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat1',
    name: '아우터',
    items: [],
    filters: { styles: [], subCategory: '', priceRange: [0, 1000000], myClosetOnly: false },
  },
  {
    id: 'cat2',
    name: '상의',
    items: [],
    filters: { styles: [], subCategory: '', priceRange: [0, 1000000], myClosetOnly: false },
  },
  {
    id: 'cat3',
    name: '하의',
    items: [],
    filters: { styles: [], subCategory: '', priceRange: [0, 1000000], myClosetOnly: false },
  },
];

const DRAG_TYPE = 'CATEGORY';

interface DraggableCategoryProps {
  category: Category;
  index: number;
  moveCategory: (dragIndex: number, hoverIndex: number) => void;
  removeCategory: (id: string) => void;
  updateCategoryFilters: (id: string, filters: CategoryFilters) => void;
  toggleProductPin: (categoryId: string, productId: string) => void;
}

function DraggableCategory({
  category,
  index,
  moveCategory,
  removeCategory,
  updateCategoryFilters,
  toggleProductPin
}: DraggableCategoryProps) {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [showFilters, setShowFilters] = useState(false);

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
      if (!ref.current) {
        return;
      }
      const dragIndex = item.index;
      const hoverIndex = index;

      if (dragIndex === hoverIndex) {
        return;
      }

      const hoverBoundingRect = ref.current?.getBoundingClientRect();
      const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;
      const clientOffset = monitor.getClientOffset();
      const hoverClientY = clientOffset!.y - hoverBoundingRect.top;

      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) {
        return;
      }

      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) {
        return;
      }

      moveCategory(dragIndex, hoverIndex);
      item.index = hoverIndex;
    },
  });

  preview(drop(ref));

  const toggleStyle = (style: string) => {
    const newStyles = category.filters.styles.includes(style)
      ? category.filters.styles.filter(s => s !== style)
      : [...category.filters.styles, style];

    updateCategoryFilters(category.id, {
      ...category.filters,
      styles: newStyles,
    });
  };

  const toggleMyCloset = () => {
    updateCategoryFilters(category.id, {
      ...category.filters,
      myClosetOnly: !category.filters.myClosetOnly,
    });
  };

  const updatePriceRange = (min: number, max: number) => {
    updateCategoryFilters(category.id, {
      ...category.filters,
      priceRange: [min, max],
    });
  };

  const updateSubCategory = (subCategory: string) => {
    updateCategoryFilters(category.id, {
      ...category.filters,
      subCategory,
    });
  };

  return (
    <div
      ref={ref}
      className="relative group mb-6"
      style={{ opacity: isDragging ? 0.5 : 1 }}
    >
      {/* Category Header */}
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
            className="text-gray-400 hover:text-[#54738C] transition-colors"
          >
            <Filter size={18} />
          </button>
          <button
            onClick={() => removeCategory(category.id)}
            className="text-gray-400 hover:text-red-500 transition-colors"
          >
            <X size={18} />
          </button>

        </div>
      </div>

      {/* Category-specific Filter Options */}
      {showFilters && (
        <div className="mb-4 mx-4 space-y-3 bg-[#F4F7F8] p-4 rounded-lg">
          {/* My Closet Toggle */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#11181c]">내 옷장만 보기</span>
            <button
              onClick={toggleMyCloset}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${category.filters.myClosetOnly ? 'bg-[#54738C] text-white' : 'bg-white text-gray-700 border border-gray-300'
                }`}
            >
              {category.filters.myClosetOnly ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Sub-category Filter - Button Style */}
          <div>
            <h4 className="text-xs font-semibold text-[#11181c] mb-2">소분류</h4>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => updateSubCategory('')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${category.filters.subCategory === ''
                  ? 'bg-[#54738C] text-white'
                  : 'bg-white text-gray-700 border border-gray-300'
                  }`}
              >
                전체
              </button>
              {((category as any).__subCategories ?? SUB_CATEGORIES[category.name] ?? []).map((sub: string) => (
                <button
                  key={sub}
                  onClick={() => updateSubCategory(sub)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${category.filters.subCategory === sub
                    ? 'bg-[#54738C] text-white'
                    : 'bg-white text-gray-700 border border-gray-300'
                    }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          {/* Style Filter */}
          <div>
            <h4 className="text-xs font-semibold text-[#11181c] mb-2">스타일</h4>
            <div className="flex flex-wrap gap-2">
              {STYLES.slice(0, 6).map(style => (
                <button
                  key={style}
                  onClick={() => toggleStyle(style)}
                  className={`px-2 py-1 rounded-full text-xs font-medium transition-colors ${category.filters.styles.includes(style)
                    ? 'bg-[#54738C] text-white'
                    : 'bg-white text-gray-700 border border-gray-300'
                    }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          {/* Price Range Filter */}
          <div>
            <h4 className="text-xs font-semibold text-[#11181c] mb-2">가격 범위</h4>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={category.filters.priceRange[0]}
                onChange={(e) => updatePriceRange(Number(e.target.value), category.filters.priceRange[1])}
                placeholder="최소"
                className="w-full px-2 py-1.5 rounded-lg border border-gray-300 text-xs"
              />
              <span className="text-gray-500 text-xs">~</span>
              <input
                type="number"
                value={category.filters.priceRange[1]}
                onChange={(e) => updatePriceRange(category.filters.priceRange[0], Number(e.target.value))}
                placeholder="최대"
                className="w-full px-2 py-1.5 rounded-lg border border-gray-300 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* Horizontal Scroll Container - Images Only */}
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
        {/* Left spacer for first item centering */}
        <div className="flex-shrink-0 w-[calc(50vw-60px-16px)]" />

        {category.items.map((product) => {
          const isPinned = category.pinnedProductIds?.has(product.id);
          return (
            <div
              key={product.id}
              className="relative flex-shrink-0 w-[120px] h-[120px] snap-center"
            >
              <div
                onClick={() => navigate(`/product/${product.id}`)}
                className="w-full h-full bg-[#F4F7F8] rounded-xl overflow-hidden cursor-pointer"
              >
                <img
                  src={product.thumnail}
                  alt={product.productName}
                  className="w-full h-full object-cover"
                />
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleProductPin(category.id, product.id);
                }}
                className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center transition-all shadow-sm ${isPinned
                  ? "bg-[#F57F7A] hover:bg-[#F57F7A]/90"
                  : "bg-white/90 hover:bg-white"
                  }`}
              >
                <Pin
                  size={14}
                  className={isPinned ? "text-white fill-white" : "text-gray-600"}
                />
              </button>
            </div>
          );
        })}

        {/* Right spacer for last item centering */}
        <div className="flex-shrink-0 w-[calc(50vw-60px-16px)]" />
      </div>
    </div>
  );
}

function MarketplaceListingContent() {
  const [searchParams] = useSearchParams();
  const initialStyleFilter = searchParams.get('style') || undefined;

  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [apiCategories, setApiCategories] = useState<CategoryResponse[] | null>(null);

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

  // fetch category metadata (major -> children)
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await getCategoriesApi();
        if (!mounted) return;
        setApiCategories(res);
        // initialize visible categories from API (map first few major categories)
        const initialFromApi = (res ?? []).slice(0, 3).map((c) => ({
          id: `cat_api_${c.id}`,
          name: c.name,
          items: [],
          filters: { styles: [], subCategory: '', priceRange: [0, 1000000], myClosetOnly: false },
        } as Category));
        if (initialFromApi.length) setCategories(initialFromApi);
      } catch (err) {
        setApiCategories(null);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const updateCategoryFilters = (id: string, filters: CategoryFilters) => {
    // For the selected category, fetch products from API according to filters
    setCategories(prevCategories => prevCategories.map(cat => cat.id !== id ? cat : ({ ...cat, filters })));

    (async () => {
      try {
        const target = categories.find(c => c.id === id) ?? categories[0];
        if (!target) return;

        // find api category id if available
        const apiCat = apiCategories?.find(c => c.name === target.name);
        const majorCategoryId = apiCat?.id;

        let fetched: any[] = [];
        if (filters.myClosetOnly) {
          // user's closet
          const myRes = await getMyClothesApi({ category: majorCategoryId ? [majorCategoryId] : undefined, page: 1, size: 6 });
          fetched = myRes.content.map((it: any) => ({ id: String(it.clothesId), thumnail: it.imageUrl, productName: it.productName ?? '', price: it.purchasePrice ?? undefined }));
        } else {
          const pubRes = await searchPublicClothesApi({ majorCategory: majorCategoryId, page: 1, limit: 6 });
          fetched = pubRes.content.map((it: any) => ({ id: String(it.clothesId), thumnail: it.imageUrl, productName: it.productName ?? '', price: it.price ?? undefined }));
        }

        // apply client-side filters for styles/subCategory/priceRange where backend filtering not used
        const afterFilter = fetched.filter(p => {
          if (filters.subCategory && (p.subCategory ?? '') !== filters.subCategory) return false;
          if (filters.styles.length > 0 && !(p.styles ?? []).some((s: string) => filters.styles.includes(s))) return false;
          if (p.price !== undefined) {
            if (p.price < filters.priceRange[0] || p.price > filters.priceRange[1]) return false;
          }
          return true;
        });

        setCategories(prev => prev.map(cat => cat.id === id ? { ...cat, items: afterFilter } : cat));
      } catch (err) {
        console.error('Failed to fetch products for category', err);
      }
    })();
  };

  const addCategoryWithSelection = (majorCategory: string) => {
    const newCat: Category = {
      id: `cat${Date.now()}`,
      name: majorCategory,
      items: [],
      filters: {
        styles: [],
        subCategory: '',
        priceRange: [0, 1000000],
        myClosetOnly: false,
      },
    };
    // attach subcategories from API if available
    const apiCat = apiCategories?.find(c => c.name === majorCategory);
    const withSub = apiCat?.children?.map(c => c.name) ?? SUB_CATEGORIES[majorCategory] ?? [];
    (newCat as any).__subCategories = withSub;
    setCategories([...categories, newCat]);
    setShowAddCategoryModal(false);
    // fetch initial items for the new category
    (async () => {
      try {
        const pubRes = await searchPublicClothesApi({ majorCategory: apiCat?.id, page: 1, limit: 6 });
        const fetched = pubRes.content.map((it: any) => ({ id: String(it.clothesId), thumnail: it.imageUrl, productName: it.productName ?? '', price: it.price ?? undefined }));
        setCategories(prev => prev.map(cat => cat.id === newCat.id ? { ...cat, items: fetched } : cat));
      } catch (err) {
        // ignore
      }
    })();
  };

  const togglePin = (id: string) => {
    setCategories(prevCategories =>
      prevCategories.map(cat => {
        if (cat.id !== id) return cat;
        return {
          ...cat,
          pinnedProductIds: cat.pinnedProductIds ? undefined : new Set(cat.items.map(p => p.id)),
        };
      })
    );
  };

  const toggleProductPin = (categoryId: string, productId: string) => {
    setCategories(prevCategories =>
      prevCategories.map(cat => {
        if (cat.id !== categoryId) return cat;

        const newPinnedSet = new Set(cat.pinnedProductIds || []);
        if (newPinnedSet.has(productId)) {
          newPinnedSet.delete(productId);
        } else {
          newPinnedSet.add(productId);
        }

        return {
          ...cat,
          pinnedProductIds: newPinnedSet.size > 0 ? newPinnedSet : undefined,
        };
      })
    );
  };

  const handleAIRecommendation = async () => {
    try {
      const newCats = await Promise.all(categories.map(async (cat) => {
        // 분리
        const pinnedProducts = cat.items.filter(item => cat.pinnedProductIds?.has(item.id));
        const unpinnedCount = cat.items.length - pinnedProducts.length;
        if (unpinnedCount === 0) return cat;

        // find api category id
        const apiCat = apiCategories?.find(c => c.name === cat.name);
        const majorCategoryId = apiCat?.id;

        // fetch pool
        let pool: any[] = [];
        if (cat.filters.myClosetOnly) {
          const myRes = await getMyClothesApi({ category: majorCategoryId ? [majorCategoryId] : undefined, page: 1, size: 100 });
          pool = myRes.content.map((it: any) => ({ id: String(it.clothesId), thumnail: it.imageUrl, productName: it.productName ?? '', price: it.purchasePrice ?? undefined, styles: it.styles }));
        } else {
          const pubRes = await searchPublicClothesApi({ majorCategory: majorCategoryId, page: 1, limit: 100 });
          pool = pubRes.content.map((it: any) => ({ id: String(it.clothesId), thumnail: it.imageUrl, productName: it.productName ?? '', price: it.price ?? undefined, styles: it.styles }));
        }

        // apply filters and exclude pinned
        let candidates = pool.filter(p => !cat.pinnedProductIds?.has(p.id));
        if (cat.filters.subCategory) candidates = candidates.filter(p => (p.subCategory ?? '') === cat.filters.subCategory);
        if (cat.filters.styles.length > 0) candidates = candidates.filter(p => (p.styles ?? []).some((s: string) => cat.filters.styles.includes(s)));
        candidates = candidates.filter(p => p.price === undefined || (p.price >= cat.filters.priceRange[0] && p.price <= cat.filters.priceRange[1]));

        // shuffle and pick
        const shuffled = candidates.sort(() => Math.random() - 0.5);
        const newUnpinned = shuffled.slice(0, unpinnedCount);

        const newItems = cat.items.map(item => cat.pinnedProductIds?.has(item.id) ? item : (newUnpinned.shift() || item));

        return { ...cat, items: newItems };
      }));

      setCategories(newCats);
    } catch (err) {
      console.error('AI recommendation failed', err);
    }
  };

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto pb-20 relative">
      {/* Header */}
      <Header title="RE:FIT" showLogo={true} />

      {/* Main Content */}
      <div className="pt-[60px]">
        {/* Search Bar with AI Button */}
        <div className="px-4 pt-4 pb-2 flex items-center gap-2">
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

          {/* AI Recommendation Button */}
          <button
            onClick={handleAIRecommendation}
            className="h-10 px-4 bg-gradient-to-br from-[#2281B9] to-[#1a6591] text-white rounded-lg shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 flex-shrink-0"
            title="AI 조합 추천"
          >
            <Sparkles size={18} />
            <span className="text-sm font-medium">AI 추천</span>
          </button>
        </div>

        {/* Categories List */}
        <div className="pt-4">
          {categories.map((category, index) => (
            <DraggableCategory
              key={category.id}
              category={category}
              index={index}
              moveCategory={moveCategory}
              removeCategory={removeCategory}
              updateCategoryFilters={updateCategoryFilters}
              toggleProductPin={toggleProductPin}
            />
          ))}

          {/* Add Category Button */}
          <div className="px-4">
            <button
              onClick={() => setShowAddCategoryModal(true)}
              className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 text-sm flex items-center justify-center gap-2 hover:bg-[#F4F7F8] transition-colors"
            >
              <Plus size={18} /> 대분류 추가하기
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <BottomNav currentPage="marketplace" />

      {/* Floating Chat Button */}
      <FloatingChatButton />

      {/* Add Category Modal */}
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
              {(apiCategories ? apiCategories.map(c => c.name) : MAJOR_CATEGORIES).map(category => (
                <button
                  key={category}
                  onClick={() => addCategoryWithSelection(category)}
                  className="px-4 py-3 bg-[#F4F7F8] hover:bg-[#54738C] hover:text-white rounded-lg text-sm font-medium transition-colors text-gray-700"
                >
                  {category}
                </button>
              ))}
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