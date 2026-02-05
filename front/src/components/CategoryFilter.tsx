import { useState, useEffect } from "react";
import { RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
import type { StyleOrBodyTypeResponse } from "@/types/metadata";

export interface BaseFilters {
    styles: string[];
    subCategory: string;
    minPrice?: number;
    maxPrice?: number;
    priceBasis: "PRICE" | "BID";
    sort: "LATEST" | "POPULAR" | "PRICE_ASC" | "PRICE_DESC";
    searchQuery?: string;
    [key: string]: any;
}

export const SORT_OPTIONS = [
    { value: "LATEST", label: "최신순" },
    { value: "POPULAR", label: "인기순" },
    { value: "PRICE_ASC", label: "가격 낮은순" },
    { value: "PRICE_DESC", label: "가격 높은순" },
] as const;

interface CategoryFilterProps<T extends BaseFilters> {
    filters: T;
    onUpdate: (newFilters: Partial<T>) => void;
    onClose?: () => void;
    styles: StyleOrBodyTypeResponse[];
    subCategories?: string[];
    showSearch?: boolean;
    showPrice?: boolean;
    showSubCategory?: boolean;
    renderSourceSelector?: (filters: T, onUpdate: (newFilters: Partial<T>) => void) => React.ReactNode;
}

export default function CategoryFilter<T extends BaseFilters>({
    filters: initialFilters,
    onUpdate: commitUpdate,
    onClose,
    styles,
    subCategories = [],
    showSearch = true,
    showPrice = true,
    showSubCategory = true,
    renderSourceSelector,
}: CategoryFilterProps<T>) {

    // 1. Local State
    const [filters, setFilters] = useState<T>(initialFilters);

    // Animation States
    const [isVisible, setIsVisible] = useState(false);
    const [isClosing, setIsClosing] = useState(false);

    // Price Inputs
    const [tempMinPrice, setTempMinPrice] = useState<string>(
        initialFilters.minPrice?.toString() ?? ""
    );
    const [tempMaxPrice, setTempMaxPrice] = useState<string>(
        initialFilters.maxPrice?.toString() ?? ""
    );

    // 2. Sync with Parent
    useEffect(() => {
        setFilters(initialFilters);
        setTempMinPrice(initialFilters.minPrice?.toString() ?? "");
        setTempMaxPrice(initialFilters.maxPrice?.toString() ?? "");

        // Mount Animation
        const timer = setTimeout(() => setIsVisible(true), 10);
        return () => clearTimeout(timer);
    }, [initialFilters]);

    // 3. Sync Temp Prices to Filter State
    useEffect(() => {
        const min = tempMinPrice ? Number(tempMinPrice) : undefined;
        const max = tempMaxPrice ? Number(tempMaxPrice) : undefined;

        // Only update if values actually changed and are valid or both empty
        if (min !== filters.minPrice || max !== filters.maxPrice) {
            if (min !== undefined && max !== undefined && min > max) {
                // Invalid range, don't sync to filters yet
                return;
            }
            setFilters(prev => ({ ...prev, minPrice: min, maxPrice: max }));
        }
    }, [tempMinPrice, tempMaxPrice, filters.minPrice, filters.maxPrice]);

    // 3. Update Helper
    const onUpdate = (patch: Partial<T>) => {
        setFilters((prev) => ({ ...prev, ...patch }));
    };

    const [isPriceOpen, setIsPriceOpen] = useState(false);
    const [isSubCatOpen, setIsSubCatOpen] = useState(false);



    const resetPriceRange = () => {
        setTempMinPrice("");
        setTempMaxPrice("");
        onUpdate({ minPrice: undefined, maxPrice: undefined } as unknown as Partial<T>);
    };

    const isPriceInvalid =
        tempMinPrice &&
        tempMaxPrice &&
        Number(tempMinPrice) > Number(tempMaxPrice);

    // Final Apply (With Height & Fade Animation)
    const handleApply = () => {
        commitUpdate(filters);

        // Start closing animation (Height collapse + Fade out)
        setIsClosing(true);

        // Wait for animation to finish before unmount
        setTimeout(() => {
            onClose?.();
        }, 240); // Matches wrapper duration
    };

    // Reset
    const handleReset = () => {
        // 필수 기본값으로 리셋
        // myClosetOnly는 renderSourceSelector가 제어하므로 여기서는 리셋 안하거나,
        // 부모에게직접 전달해야 하는데 renderSourceSelector는 로컬 제어가 아님.
        // 하지만 filters.myClosetOnly도 있으므로 초기화 시도 가능.
        // 단, renderSourceSelector가 외부 버튼이면, 이 로컬 상태 변화가 반영 안될 수 있음.
        // 하지만 여기선 일단 필터값 리생.
        const resetState = {
            ...filters,
            styles: [],
            subCategory: "",
            minPrice: undefined,
            maxPrice: undefined,
            priceBasis: "PRICE",
            sort: "LATEST",
            searchQuery: "",
            myClosetOnly: false,
        } as T;

        setFilters(resetState);
        setTempMinPrice("");
        setTempMaxPrice("");
    };

    // Style Expansion State
    const [isStylesExpanded, setIsStylesExpanded] = useState(false);

    return (
        <div
            className={`
                grid transition-[grid-template-rows,margin] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)]
                ${isVisible && !isClosing ? 'grid-rows-[1fr] mb-6' : 'grid-rows-[0fr] mb-0'}
            `}
        >
            <div className="overflow-hidden px-1">
                <div
                    className={`
                        space-y-5 bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_10px_40px_rgba(0,0,0,0.06)]
                        transform transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] origin-top
                        ${isVisible && !isClosing
                            ? 'opacity-100 translate-y-0 scale-100'
                            : 'opacity-0 -translate-y-3 scale-[0.98]'}
                    `}
                >
                    {/* 1. Header Row: Search + Sort + Closet Logic */}
                    <div className="flex items-center gap-3">
                        {/* Search Bar - Flex Grow */}
                        {showSearch && (
                            <div className="relative group flex-1">
                                <input
                                    type="text"
                                    placeholder="검색어 입력"
                                    value={filters.searchQuery || ""}
                                    onChange={(e) =>
                                        onUpdate({ searchQuery: e.target.value } as unknown as Partial<T>)
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.currentTarget.blur();
                                        }
                                    }}
                                    className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-transparent rounded-xl text-sm focus:bg-white focus:border-[#54738C] focus:ring-2 focus:ring-[#54738C]/10 outline-none transition-all placeholder:text-gray-400"
                                />
                                <svg
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#54738C] transition-colors"
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <circle cx="11" cy="11" r="8"></circle>
                                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                </svg>
                            </div>
                        )}

                        {/* Sort - Fixed Width */}
                        {(showSearch || showPrice) && (
                            <div className="relative w-[110px] shrink-0">
                                <select
                                    value={filters.sort}
                                    onChange={(e) => {
                                        const newSort = e.target.value as any;
                                        setFilters(prev => ({ ...prev, sort: newSort }));
                                        commitUpdate({ ...filters, sort: newSort });
                                    }}
                                    className="appearance-none w-full bg-white border border-gray-200 text-gray-800 text-sm rounded-xl focus:ring-[#54738C] focus:border-[#54738C] px-3 py-2.5 outline-none font-medium pr-8 truncate"
                                >
                                    {SORT_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                            </div>
                        )}
                    </div>

                    {/* 2. My Closet (Toggle Area) */}
                    {renderSourceSelector && (
                        <div className="flex justify-start">
                            {renderSourceSelector(filters, onUpdate)}
                        </div>
                    )}

                    <div className="h-px bg-gray-100" />

                    {/* 3. Styles (Collapsible) */}
                    {showSearch && styles.length > 0 && (
                        <div>
                            <div className="flex items-center justify-between mb-3 px-1">
                                <h4 className="text-sm font-bold text-gray-800">
                                    스타일
                                </h4>
                                <button
                                    onClick={() => setIsStylesExpanded(!isStylesExpanded)}
                                    className="text-xs text-gray-400 hover:text-[#54738C] flex items-center gap-1"
                                >
                                    {isStylesExpanded ? '접기' : '더보기'}
                                    {isStylesExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                </button>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {(() => {
                                    const girlishIndex = styles.findIndex(s => s.name === '걸리시');
                                    const visibleLimit = girlishIndex !== -1 ? girlishIndex + 1 : 10;
                                    const visibleStyles = isStylesExpanded ? styles : styles.slice(0, visibleLimit);

                                    return visibleStyles.map((styleObj) => {
                                        const style = styleObj.name;
                                        const isSelected = filters.styles.includes(style);
                                        return (
                                            <button
                                                key={style}
                                                onClick={() => {
                                                    const newStyles = isSelected
                                                        ? filters.styles.filter((s) => s !== style)
                                                        : [...filters.styles, style];
                                                    onUpdate({ styles: newStyles } as unknown as Partial<T>);
                                                }}
                                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${isSelected
                                                    ? "bg-black border-black text-white shadow-md transform scale-105"
                                                    : "bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                                                    }`}
                                            >
                                                #{style}
                                            </button>
                                        );
                                    });
                                })()}
                            </div>
                        </div>
                    )}

                    {/* 4. SubCategory */}
                    {showSubCategory && subCategories.length > 0 && (
                        <div className={`rounded-xl border transition-all duration-200 ${isSubCatOpen ? 'border-gray-200 bg-white ring-2 ring-gray-50' : 'border-gray-200 bg-gray-50/50'}`}>
                            <button
                                onClick={() => setIsSubCatOpen(!isSubCatOpen)}
                                className="w-full flex items-center justify-between px-4 py-3"
                            >
                                <div className="flex items-center gap-2 max-w-[80%]">
                                    <span className="text-sm font-bold text-gray-800 shrink-0">
                                        카테고리
                                    </span>
                                    <span className="text-xs text-[#54738C] font-semibold truncate bg-[#54738C]/10 px-2 py-0.5 rounded-full">
                                        {filters.subCategory || "전체"}
                                    </span>
                                </div>
                                <div className={`transition-transform duration-200 ${isSubCatOpen ? 'rotate-180' : ''}`}>
                                    <ChevronDown size={18} className="text-gray-400" />
                                </div>
                            </button>

                            {isSubCatOpen && (
                                <div className="p-4 border-t border-gray-100 animate-fade-in">
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            onClick={() => onUpdate({ subCategory: "" } as unknown as Partial<T>)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${filters.subCategory === ""
                                                ? "bg-[#54738C] border-[#54738C] text-white shadow-md"
                                                : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                                                }`}
                                        >
                                            전체
                                        </button>
                                        {subCategories.map((sub) => {
                                            const isActive = filters.subCategory === sub;
                                            return (
                                                <button
                                                    key={sub}
                                                    onClick={() => onUpdate({ subCategory: sub } as unknown as Partial<T>)}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${isActive
                                                        ? "bg-[#54738C] border-[#54738C] text-white shadow-md"
                                                        : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                                                        }`}
                                                >
                                                    {sub}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* 5. Price Range */}
                    {showPrice && (
                        <div className={`rounded-xl border transition-all duration-200 ${isPriceOpen ? 'border-gray-200 bg-white ring-2 ring-gray-50' : 'border-gray-200 bg-gray-50/50'}`}>
                            <button
                                onClick={() => setIsPriceOpen(!isPriceOpen)}
                                className="w-full flex items-center justify-between px-4 py-3"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-gray-800">
                                        가격 범위
                                    </span>
                                    {(filters.minPrice !== undefined || filters.maxPrice !== undefined) && (
                                        <span className="text-[10px] text-[#54738C] font-bold bg-[#54738C]/10 px-2 py-0.5 rounded-full">
                                            ON
                                        </span>
                                    )}
                                </div>
                                <div className={`transition-transform duration-200 ${isPriceOpen ? 'rotate-180' : ''}`}>
                                    <ChevronDown size={18} className="text-gray-400" />
                                </div>
                            </button>

                            {isPriceOpen && (
                                <div className="p-4 border-t border-gray-100 space-y-4 animate-fade-in">
                                    <div className="flex bg-gray-100 p-1 rounded-lg">
                                        <button
                                            onClick={() => {
                                                setFilters(prev => ({ ...prev, priceBasis: "PRICE" }));
                                                commitUpdate({ ...filters, priceBasis: "PRICE" });
                                            }}
                                            className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${filters.priceBasis === "PRICE"
                                                ? "bg-white text-[#54738C] shadow-sm"
                                                : "text-gray-400 hover:text-gray-600"
                                                }`}
                                        >
                                            판매가
                                        </button>
                                        <button
                                            onClick={() => {
                                                setFilters(prev => ({ ...prev, priceBasis: "BID" }));
                                                commitUpdate({ ...filters, priceBasis: "BID" });
                                            }}
                                            className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${filters.priceBasis === "BID"
                                                ? "bg-white text-[#54738C] shadow-sm"
                                                : "text-gray-400 hover:text-gray-600"
                                                }`}
                                        >
                                            입찰가
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="flex-1 relative">
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                placeholder="0"
                                                value={tempMinPrice}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(/[^0-9]/g, '');
                                                    if (val === '') {
                                                        setTempMinPrice('');
                                                        return;
                                                    }
                                                    const num = Number(val);
                                                    if (num > 2100000000) {
                                                        setTempMinPrice('2100000000');
                                                        return;
                                                    }
                                                    setTempMinPrice(val);
                                                }}
                                                className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:border-[#54738C] focus:ring-2 focus:ring-[#54738C]/10 outline-none transition-all text-right"
                                            />
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">MIN</span>
                                        </div>
                                        <span className="text-gray-300 font-light">~</span>
                                        <div className="flex-1 relative">
                                            <input
                                                type="text"
                                                inputMode="numeric"
                                                placeholder="∞"
                                                value={tempMaxPrice}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(/[^0-9]/g, '');
                                                    if (val === '') {
                                                        setTempMaxPrice('');
                                                        return;
                                                    }
                                                    const num = Number(val);
                                                    if (num > 2100000000) {
                                                        setTempMaxPrice('2100000000');
                                                        return;
                                                    }
                                                    setTempMaxPrice(val);
                                                }}
                                                className="w-full px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:border-[#54738C] focus:ring-2 focus:ring-[#54738C]/10 outline-none transition-all text-right"
                                            />
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">MAX</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={resetPriceRange}
                                            className="w-full py-2.5 rounded-lg text-gray-500 bg-gray-100 hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 text-sm font-bold"
                                        >
                                            <RotateCcw size={16} />
                                            가격대 초기화
                                        </button>
                                    </div>
                                    {isPriceInvalid && (
                                        <p className="text-xs text-red-500 font-medium text-center">
                                            최소 가격이 최대 가격보다 클 수 없습니다.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}


                    {/* 6. Action Buttons (Apply / Reset) */}
                    <div className="flex items-center gap-3 pt-4 border-t border-gray-100 mt-4">
                        <button
                            onClick={handleReset}
                            className="px-6 py-3.5 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-200 transition-colors"
                        >
                            초기화
                        </button>
                        <button
                            onClick={handleApply}
                            className="flex-1 py-3.5 bg-[#11181c] text-white rounded-xl text-sm font-bold hover:bg-black transition-all shadow-[0_4px_14px_rgba(0,0,0,0.15)] active:scale-[0.98]"
                        >
                            필터 결과 보기
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
