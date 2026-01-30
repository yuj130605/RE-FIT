import React, { useState, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Search, Plus, X, GripVertical, Filter, Pin, Sparkles, MessageCircle } from 'lucide-react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import { products } from '@/data/mockProducts';

interface CategoryFilters {
  styles: string[];
  subCategory: string;
  priceRange: [number, number];
  myClosetOnly: boolean;
}

interface Category {
  id: string;
  name: string;
  items: typeof products;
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
    items: products.filter(p => p.majorCategory === '아우터').slice(0, 6),
    filters: {
      styles: [],
      subCategory: '',
      priceRange: [0, 1000000],
      myClosetOnly: false,
    },
  },
  {
    id: 'cat2',
    name: '상의',
    items: products.filter(p => p.majorCategory === '상의').slice(0, 6),
    filters: {
      styles: [],
      subCategory: '',
      priceRange: [0, 1000000],
      myClosetOnly: false,
    },
  },
  {
    id: 'cat3',
    name: '하의',
    items: products.filter(p => p.majorCategory === '하의').slice(0, 6),
    filters: {
      styles: [],
      subCategory: '',
      priceRange: [0, 1000000],
      myClosetOnly: false,
    },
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
              {SUB_CATEGORIES[category.name]?.map(sub => (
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStyleFilter = searchParams.get('style') || undefined;

  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);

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

  const updateCategoryFilters = (id: string, filters: CategoryFilters) => {
    setCategories(prevCategories =>
      prevCategories.map(cat => {
        if (cat.id !== id) return cat;

        // Apply filters to items
        let filteredProducts = products.filter(p => p.majorCategory === cat.name);

        if (filters.myClosetOnly) {
          filteredProducts = filteredProducts.filter(p => p.userId === 1);
        }
        if (filters.styles.length > 0) {
          filteredProducts = filteredProducts.filter(p =>
            p.styles.some(s => filters.styles.includes(s))
          );
        }
        if (filters.subCategory) {
          filteredProducts = filteredProducts.filter(p => p.subCategory === filters.subCategory);
        }
        filteredProducts = filteredProducts.filter(p =>
          p.price >= filters.priceRange[0] && p.price <= filters.priceRange[1]
        );

        return {
          ...cat,
          filters,
          items: filteredProducts,
        };
      })
    );
  };

  const addCategoryWithSelection = (majorCategory: string) => {
    const newCat: Category = {
      id: `cat${Date.now()}`,
      name: majorCategory,
      items: products.filter(p => p.majorCategory === majorCategory).slice(0, 6),
      filters: {
        styles: [],
        subCategory: '',
        priceRange: [0, 1000000],
        myClosetOnly: false,
      },
    };
    setCategories([...categories, newCat]);
    setShowAddCategoryModal(false);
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

  const handleAIRecommendation = () => {
    setCategories(prevCategories =>
      prevCategories.map(cat => {
        // 각 카테고리에서 핀된 상품과 핀 안 된 상품을 분리
        const pinnedProducts = cat.items.filter(item =>
          cat.pinnedProductIds?.has(item.id)
        );
        const unpinnedCount = cat.items.length - pinnedProducts.length;

        if (unpinnedCount === 0) {
          // 모든 상품이 핀되어 있으면 그대로 유지
          return cat;
        }

        // 핀 안 된 자리에 들어갈 새로운 상품 가져오기
        let allProducts = products.filter(p => p.majorCategory === cat.name);

        // 필터 적용 (동일한 필터 조건 유지)
        if (cat.filters.myClosetOnly) {
          allProducts = allProducts.filter(p => p.userId === 1);
        }
        if (cat.filters.styles.length > 0) {
          allProducts = allProducts.filter(p =>
            p.styles.some(s => cat.filters.styles.includes(s))
          );
        }
        if (cat.filters.subCategory) {
          allProducts = allProducts.filter(p => p.subCategory === cat.filters.subCategory);
        }
        allProducts = allProducts.filter(p =>
          p.price >= cat.filters.priceRange[0] && p.price <= cat.filters.priceRange[1]
        );

        // 이미 핀된 상품은 제외
        allProducts = allProducts.filter(p =>
          !cat.pinnedProductIds?.has(p.id)
        );

        // 랜덤하게 섞기
        const shuffled = allProducts.sort(() => Math.random() - 0.5);
        const newUnpinnedProducts = shuffled.slice(0, unpinnedCount);

        // 핀된 상품과 새로운 상품 합치기 (원래 순서 유지)
        const newItems = cat.items.map(item => {
          if (cat.pinnedProductIds?.has(item.id)) {
            return item; // 핀된 상품은 그대로
          } else {
            return newUnpinnedProducts.shift() || item; // 핀 안 된 상품은 교체
          }
        });

        return {
          ...cat,
          items: newItems,
        };
      })
    );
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
      <button
        onClick={() => navigate("/chat")}
        className="fixed bottom-24 right-6 w-14 h-14 bg-[#54738C] rounded-full shadow-lg flex items-center justify-center hover:bg-[#2281B9]/90 transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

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
              {MAJOR_CATEGORIES.map(category => (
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