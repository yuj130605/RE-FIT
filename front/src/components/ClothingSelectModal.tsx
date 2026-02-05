import { useState, useEffect, useRef } from 'react';
import { X, ShoppingBag, User, Globe, Filter, Ban } from 'lucide-react';
import { searchPublicClothesApi, getMyClothesApi } from '@/api/clothes';
import type { FittingPart, FittingProduct } from '@/types/fitting';
import type { CategoryResponse, StyleOrBodyTypeResponse } from "@/types/metadata";
import CategoryFilter, { type BaseFilters } from "@/components/CategoryFilter";
import { getStylesApi } from '@/api/metadata';

interface ClothingSelectModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialPart: FittingPart;
    onSelect: (part: FittingPart, product: FittingProduct) => void;
    categoryIds: Record<FittingPart, number>;
    userId: number;
    allCategories?: CategoryResponse[];
    onExclude?: () => void;
    onDetail?: (productId: number) => void;
}

interface FilterState extends BaseFilters {
    myClosetOnly: boolean;
}

const PART_LABELS: Record<FittingPart, string> = {
    outer: '아우터',
    top: '상의',
    bottom: '바지',
    onepiece: '원피스',
    shoes: '신발',
    bag: '가방',
    acc: '소품',
};

const PART_ORDER: FittingPart[] = ['outer', 'top', 'bottom', 'onepiece', 'shoes', 'bag', 'acc'];

import { useNavigate } from 'react-router';

export default function ClothingSelectModal({
    isOpen,
    onClose,
    initialPart,
    onSelect,
    categoryIds,
    userId,
    allCategories = [],
    onExclude,
    onDetail,
}: ClothingSelectModalProps) {
    const navigate = useNavigate();
    const [activePart, setActivePart] = useState<FittingPart>(initialPart);
    // Remove separate source state, integrate into filters
    // const [source, setSource] = useState<'MY' | 'PUBLIC'>('PUBLIC'); 

    const [filters, setFilters] = useState<FilterState>({
        styles: [],
        subCategory: "",
        minPrice: undefined,
        maxPrice: undefined,
        priceBasis: "PRICE",
        sort: "LATEST",
        searchQuery: "",
        myClosetOnly: false, // Default to PUBLIC
    });

    const [items, setItems] = useState<FittingProduct[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);

    const [styles, setStyles] = useState<StyleOrBodyTypeResponse[]>([]);
    const [showFilter, setShowFilter] = useState(false);

    // AbortController to cancel stale requests
    const abortControllerRef = useRef<AbortController | null>(null);
    // Track current loading part to prevent race conditions
    const loadingPartRef = useRef<FittingPart | null>(null);

    useEffect(() => {
        getStylesApi().then(res => setStyles(res || []));
    }, []);

    // Reset state when modal opens or initialPart changes
    useEffect(() => {
        if (isOpen) {
            setActivePart(initialPart);
            setShowFilter(false);
            // Clear items immediately when opening
            setItems([]);
            setPage(0);
            setHasMore(true);
        }
    }, [isOpen, initialPart]);

    useEffect(() => {
        if (isOpen && categoryIds[activePart] !== 0) {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }

            setItems([]);
            setPage(0);
            setHasMore(true);
            setShowFilter(false);
            loadItems(0, categoryIds[activePart], activePart);
        }
    }, [activePart, isOpen, categoryIds, filters]);

    const loadItems = async (pageNum: number, categoryId: number, forPart: FittingPart) => {
        if (categoryId === 0) return;

        // Create new AbortController for this request
        const controller = new AbortController();
        abortControllerRef.current = controller;
        loadingPartRef.current = forPart;

        // Determine Category IDs (Major + Sub)
        let targetIds: number[] = [];
        const mainCat = allCategories.find(c => c.id === categoryId);

        if (filters.subCategory && mainCat?.children) {
            const sub = mainCat.children.find(c => c.name === filters.subCategory);
            if (sub) targetIds = [sub.id];
        } else {
            targetIds = [categoryId];
            if (mainCat && mainCat.children) {
                targetIds.push(...mainCat.children.map(c => c.id));
            }
        }

        console.log(`[ClothingSelectModal] Loading ${forPart} items (IDs: ${targetIds.join(',')}) Page: ${pageNum}`);

        setLoading(true);
        try {
            let newItems: FittingProduct[] = [];
            let isLast = false;

            if (filters.myClosetOnly) {
                const res = await getMyClothesApi(userId, {
                    category: targetIds,
                    page: pageNum,
                    size: 20
                });

                // Check if this request was aborted or part changed
                if (controller.signal.aborted || loadingPartRef.current !== forPart) {
                    console.log(`[ClothingSelectModal] Request aborted or part changed, discarding results`);
                    return;
                }

                if (res.items && res.items.length > 0) {
                    for (const item of res.items) {
                        // @ts-ignore handles dynamic property access
                        const name = item.productName || item.product_name || item.name || '';
                        // @ts-ignore
                        const price = item.purchasePrice ?? item.purchase_price ?? item.price ?? 0;

                        newItems.push({
                            id: item.clothesId,
                            name: name,
                            imageUrl: item.imageUrl || '',
                            price: price,
                            categoryName: PART_LABELS[forPart]
                        });
                    }
                    isLast = res.currentPage >= res.totalPages;
                } else {
                    isLast = true;
                }
            } else {
                const res = await searchPublicClothesApi({
                    majorCategory: categoryId,
                    subCategory: filters.subCategory ? allCategories.find(c => c.id === categoryId)?.children?.find(ch => ch.name === filters.subCategory)?.id : undefined,
                    keyword: filters.searchQuery,
                    styleIds: filters.styles.map(s => styles.find(st => st.name === s)?.id).filter(Boolean) as number[],
                    minPrice: filters.minPrice,
                    maxPrice: filters.maxPrice,
                    priceBasis: filters.priceBasis,
                    sort: filters.sort,
                    page: pageNum,
                    limit: 20,
                });

                // Check if this request was aborted or part changed
                if (controller.signal.aborted || loadingPartRef.current !== forPart) {
                    console.log(`[ClothingSelectModal] Request aborted or part changed, discarding results`);
                    return;
                }

                if (res.items && res.items.length > 0) {
                    for (const item of res.items) {
                        // @ts-ignore
                        const name = item.productName || item.product_name || item.name || item.title || '';
                        // @ts-ignore
                        const price = item.price ?? item.currentPrice ?? item.current_price ?? item.currentBid ?? item.current_bid ?? item.minimumBid ?? item.minimum_bid ?? 0;

                        newItems.push({
                            id: item.clothesId,
                            name: name,
                            imageUrl: item.imageUrl || '',
                            price: price,
                            categoryName: PART_LABELS[forPart]
                        });
                    }
                    isLast = res.currentPage >= res.totalPages;
                } else {
                    isLast = true;
                }
            }

            // Final check before updating state
            if (loadingPartRef.current === forPart) {
                setItems(prev => pageNum === 0 ? newItems : [...prev, ...newItems]);
                setHasMore(!isLast);
            }

        } catch (e) {
            if ((e as Error).name !== 'AbortError') {
                console.error("Failed to load clothes", e);
                setHasMore(false);
            }
        } finally {
            if (loadingPartRef.current === forPart) {
                setLoading(false);
            }
        }
    };

    const handleLoadMore = () => {
        if (!loading && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            loadItems(nextPage, categoryIds[activePart], activePart);
        }
    };

    // Intersection Observer for infinite scroll
    const observerTarget = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMore && !loading) {
                    handleLoadMore();
                }
            },
            { threshold: 0.5 }
        );
        if (observerTarget.current) observer.observe(observerTarget.current);
        return () => observer.disconnect();
    }, [hasMore, loading, page, activePart, filters, allCategories]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

            <div className="relative w-full max-w-md bg-white rounded-t-3xl shadow-2xl h-[80vh] flex flex-col animate-slide-up">
                {/* Header */}
                <div className="flex items-center justify-between px-5 pt-5 pb-3">
                    <h2 className="text-lg font-bold text-gray-900">{PART_LABELS[activePart]} 선택</h2>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setShowFilter(!showFilter)}
                            className={`p-2 rounded-full transition-colors ${showFilter ? 'bg-[#54738C] text-white' : 'hover:bg-gray-100 text-gray-500'}`}
                        >
                            <Filter size={20} />
                        </button>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* Content List with integrated Filter */}
                <div className="flex-1 overflow-y-auto p-5">
                    {/* Exclude Button */}
                    {onExclude && (
                        <button
                            onClick={onExclude}
                            className="w-full flex items-center justify-center gap-2 py-3 mb-4 rounded-xl border border-dashed border-gray-300 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
                        >
                            <Ban size={18} />
                            <span className="font-medium text-sm">이 카테고리 입지 않기 (제외)</span>
                        </button>
                    )}

                    {/* Filters inside scrollable area */}
                    {showFilter && (
                        <div className="mb-4">
                            <CategoryFilter
                                filters={filters}
                                onUpdate={(newFilters: Partial<FilterState>) => setFilters(prev => ({ ...prev, ...newFilters }))}
                                styles={styles}
                                subCategories={
                                    allCategories.find(c => c.id === categoryIds[activePart])?.children?.map(c => c.name) || []
                                }
                                showSearch={true}
                                showPrice={true}
                                showSubCategory={true}
                                renderSourceSelector={(currentFilters, update) => (
                                    <div className="flex bg-gray-100 p-1 rounded-xl w-full mb-4">
                                        <button
                                            onClick={() => update({ myClosetOnly: true } as Partial<FilterState>)}
                                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg transition-all ${currentFilters.myClosetOnly
                                                ? 'bg-white text-gray-900 shadow-sm'
                                                : 'text-gray-500 hover:text-gray-700'
                                                }`}
                                        >
                                            <User size={16} />
                                            내 옷장
                                        </button>
                                        <button
                                            onClick={() => update({ myClosetOnly: false } as Partial<FilterState>)}
                                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg transition-all ${!currentFilters.myClosetOnly
                                                ? 'bg-white text-gray-900 shadow-sm'
                                                : 'text-gray-500 hover:text-gray-700'
                                                }`}
                                        >
                                            <Globe size={16} />
                                            둘러보기
                                        </button>
                                    </div>
                                )}
                                onClose={() => setShowFilter(false)}
                            />
                        </div>
                    )}

                    {items.length === 0 && !loading ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 min-h-[50vh]">
                            <ShoppingBag size={48} className="mb-3 opacity-50" />
                            <p className="text-sm">등록된 아이템이 없습니다</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            {/* Skeleton Loader for Initial Load */}
                            {loading && items.length === 0 && Array.from({ length: 6 }).map((_, i) => (
                                <div key={`skeleton-${i}`} className="aspect-[3/4] rounded-xl bg-gray-100 animate-pulse" />
                            ))}

                            {items.map((item, idx) => (
                                <div
                                    key={`${item.id}-${idx}`}
                                    className="relative flex flex-col bg-white rounded-xl overflow-hidden cursor-pointer border border-transparent transition-colors"
                                    onClick={() => onSelect(activePart, item)}
                                >
                                    {/* Image Wrapper */}
                                    <div className="relative aspect-[3/4] bg-gray-50 rounded-xl overflow-hidden mb-2">
                                        <img
                                            src={item.imageUrl}
                                            alt={item.name}
                                            className="w-full h-full object-cover"
                                        />

                                        {/* My Clothes Badge if from My Closet */}
                                        {filters.myClosetOnly && (
                                            <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-sm text-white text-[10px] px-2 py-0.5 rounded-full font-medium">
                                                내 옷
                                            </div>
                                        )}
                                    </div>

                                    {/* Detail Button */}
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (onDetail) {
                                                onDetail(item.id);
                                            } else {
                                                navigate(`/product/${item.id}`);
                                            }
                                        }}
                                        className="w-full h-10 flex items-center justify-center bg-gray-100 active:bg-gray-200 text-sm font-bold text-gray-700 rounded-lg transition-colors"
                                    >
                                        상세보기
                                    </button>
                                </div>
                            ))}

                            {/* Observer Target & Loader for Infinite Scroll */}
                            <div ref={observerTarget} className="col-span-2 py-4 flex justify-center">
                                {loading && items.length > 0 && (
                                    <div className="w-6 h-6 border-2 border-[#54738C] border-t-transparent rounded-full animate-spin"></div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div >
        </div >
    );
}
