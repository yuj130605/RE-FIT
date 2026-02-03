import { useState } from "react";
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
    styles: StyleOrBodyTypeResponse[];
    subCategories?: string[]; // Names of sub-categories
    renderSourceSelector?: () => React.ReactNode;
    showSearch?: boolean; // Defaults to true
    showPrice?: boolean;  // Defaults to true
    showSubCategory?: boolean; // Defaults to true
}

export default function CategoryFilter<T extends BaseFilters>({
    filters,
    onUpdate,
    styles,
    subCategories = [],
    renderSourceSelector,
    showSearch = true,
    showPrice = true,
    showSubCategory = true,
}: CategoryFilterProps<T>) {
    // Local state for Price inputs before applying
    const [tempMinPrice, setTempMinPrice] = useState<string>(
        filters.minPrice?.toString() ?? ""
    );
    const [tempMaxPrice, setTempMaxPrice] = useState<string>(
        filters.maxPrice?.toString() ?? ""
    );

    const [isPriceOpen, setIsPriceOpen] = useState(false);
    const [isSubCatOpen, setIsSubCatOpen] = useState(false);

    // Price Handlers
    const applyPriceRange = () => {
        const min = tempMinPrice ? Number(tempMinPrice) : undefined;
        const max = tempMaxPrice ? Number(tempMaxPrice) : undefined;
        if (min !== undefined && max !== undefined && min > max) {
            // Simple error handling: just don't apply
            return;
        }
        onUpdate({ minPrice: min, maxPrice: max } as unknown as Partial<T>);
    };

    const resetPriceRange = () => {
        setTempMinPrice("");
        setTempMaxPrice("");
        onUpdate({ minPrice: undefined, maxPrice: undefined } as unknown as Partial<T>);
    };

    const isPriceInvalid =
        tempMinPrice &&
        tempMaxPrice &&
        Number(tempMinPrice) > Number(tempMaxPrice);

    return (
        <div className="mb-4 space-y-4 bg-[#F8FAFB] p-4 rounded-xl border border-gray-100">

            {/* 0. Search Bar (Optional) */}
            {showSearch && (
                <div className="relative">
                    <input
                        type="text"
                        placeholder="검색어 입력..."
                        value={filters.searchQuery || ""}
                        onChange={(e) =>
                            onUpdate({ searchQuery: e.target.value } as unknown as Partial<T>)
                        }
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.currentTarget.blur();
                            }
                        }}
                        className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-xs focus:ring-[#54738C] focus:border-[#54738C] outline-none"
                    />
                    <svg
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        width="14"
                        height="14"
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

            {/* 1. Source Selector (Custom Slot) & Sort */}
            <div className="flex flex-col gap-3">
                {renderSourceSelector && (
                    <div className="flex bg-gray-100 p-1 rounded-lg">
                        {renderSourceSelector()}
                    </div>
                )}

                {/* Sort */}
                {(showSearch || showPrice) && ( // Usually if search is hidden (MyCloset), sort is also useless. Adjust if needed.
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-700 whitespace-nowrap">
                            정렬
                        </span>
                        <select
                            value={filters.sort}
                            onChange={(e) =>
                                onUpdate({ sort: e.target.value as any } as unknown as Partial<T>)
                            }
                            className="bg-white border border-gray-200 text-gray-700 text-xs rounded-lg focus:ring-[#54738C] focus:border-[#54738C] block w-full p-2"
                        >
                            {SORT_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* 2. Price Range (Accordion) - only show if requested */}
            {showPrice && (
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <button
                        onClick={() => setIsPriceOpen(!isPriceOpen)}
                        className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[#11181c]">
                                가격 범위
                            </span>
                            {(filters.minPrice !== undefined ||
                                filters.maxPrice !== undefined) && (
                                    <span className="text-[10px] text-[#54738C] font-medium bg-[#54738C]/10 px-1.5 py-0.5 rounded">
                                        적용중
                                    </span>
                                )}
                        </div>
                        {isPriceOpen ? (
                            <ChevronUp size={14} className="text-gray-500" />
                        ) : (
                            <ChevronDown size={14} className="text-gray-500" />
                        )}
                    </button>

                    {isPriceOpen && (
                        <div className="p-3 border-t border-gray-200 space-y-3">
                            {/* Price Basis Selector */}
                            <div className="flex bg-[#F4F7F8] p-1 rounded-lg">
                                <button
                                    onClick={() =>
                                        onUpdate({ priceBasis: "PRICE" } as unknown as Partial<T>)
                                    }
                                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${filters.priceBasis === "PRICE"
                                        ? "bg-white text-[#54738C] shadow-sm"
                                        : "text-gray-400 hover:text-gray-600"
                                        }`}
                                >
                                    판매가
                                </button>
                                <button
                                    onClick={() =>
                                        onUpdate({ priceBasis: "BID" } as unknown as Partial<T>)
                                    }
                                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${filters.priceBasis === "BID"
                                        ? "bg-white text-[#54738C] shadow-sm"
                                        : "text-gray-400 hover:text-gray-600"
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
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (Number(val) > 2100000000) return;
                                            setTempMinPrice(val);
                                        }}
                                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:border-[#54738C] focus:outline-none"
                                    />
                                </div>
                                <span className="text-gray-400 text-xs">~</span>
                                <div className="flex-1">
                                    <input
                                        type="number"
                                        placeholder="최대원"
                                        value={tempMaxPrice}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (Number(val) > 2100000000) return;
                                            setTempMaxPrice(val);
                                        }}
                                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:border-[#54738C] focus:outline-none"
                                    />
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={applyPriceRange}
                                    disabled={!!isPriceInvalid}
                                    className={`flex-1 py-1.5 rounded text-xs font-medium text-white transition-colors ${isPriceInvalid
                                        ? "bg-gray-300 cursor-not-allowed"
                                        : "bg-[#54738C] hover:bg-[#435c70]"
                                        }`}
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
                            {isPriceInvalid && (
                                <p className="text-[10px] text-red-500">
                                    최소 가격이 최대 가격보다 큽니다.
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* 3. SubCategory (Accordion) */}
            {showSubCategory && subCategories.length > 0 && (
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <button
                        onClick={() => setIsSubCatOpen(!isSubCatOpen)}
                        className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                        <div className="flex items-center gap-2 max-w-[80%]">
                            <span className="text-xs font-semibold text-[#11181c] shrink-0">
                                카테고리
                            </span>
                            <span className="text-xs text-gray-500 truncate">
                                {filters.subCategory || "전체"}
                            </span>
                        </div>
                        {isSubCatOpen ? (
                            <ChevronUp size={14} className="text-gray-500" />
                        ) : (
                            <ChevronDown size={14} className="text-gray-500" />
                        )}
                    </button>

                    {isSubCatOpen && (
                        <div className="p-3 border-t border-gray-200">
                            <div className="flex flex-wrap gap-2">
                                <button
                                    onClick={() => onUpdate({ subCategory: "" } as unknown as Partial<T>)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filters.subCategory === ""
                                        ? "bg-[#54738C] text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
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
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${isActive
                                                ? "bg-[#54738C] text-white"
                                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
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

            {/* 4. Filter Style */}
            {showSearch && styles.length > 0 && ( // Hide styles if not in search mode (MyCloset uses DB/Category only)
                // User "styles are hardcoded... not loading all".
                // The previous code had `showSearch` controlling style visibility as well in VirtualFitting.
                // We will respect `showSearch` or `showPrice` implying "Public Mode".
                // But let's check: Styles are useful for filtering public items.
                // If MyCloset, styles might not be supported by API yet (based on previous edits).
                // Safest: Show styles if `showSearch` is true.
                <div>
                    <h4 className="text-xs font-semibold text-[#11181c] mb-2 px-1">
                        스타일
                    </h4>
                    <div className="flex flex-wrap gap-2">
                        {styles.map((styleObj) => { // Removed .slice(0, 10)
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
                                    className={`px-2 py-1 rounded-full text-xs font-medium transition-colors ${isSelected
                                        ? "bg-[#54738C] text-white"
                                        : "bg-white text-gray-700 border border-gray-300"
                                        }`}
                                >
                                    {style}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
