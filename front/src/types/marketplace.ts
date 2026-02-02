export interface CategoryFilters {
    styles: string[];
    subCategory: string;
    minPrice?: number;
    maxPrice?: number;
    priceBasis: 'PRICE' | 'BID';
    sort: 'LATEST' | 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC';
    myClosetOnly: boolean;
    searchQuery?: string;
}

export interface CategoryItem {
    id: string; // "cat1" or "cat_api_123"
    name: string;
    items: any[];
    filters: CategoryFilters;
    pinnedProductIds?: Set<string>;
    page: number;
    hasMore: boolean;
    isLoading: boolean;
}
