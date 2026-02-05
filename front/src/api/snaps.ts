import { api } from "@/api/axios";

/**
 * 무신사 상품 정보
 */
export type MusinsaProductInfo = {
    goodsNo: number;
    productName: string;
    brand: string;
    price: number;
    categoryId: number; // 소분류 카테고리 ID
    imageUrl: string;
};

/**
 * 스냅 정보
 * snapId는 string으로 처리 (19자리 Long, JS Number 정밀도 초과)
 */
export type SnapInfo = {
    snapId: string; // number → string
    snapThumbnailUrl: string; // image_urls[0]
    musinsaProducts: MusinsaProductInfo[];
    totalItemCount?: number;
};

/**
 * 스냅 목록 조회 응답 타입
 */
export type SnapsResponse = {
    clothesId: number;
    snaps: SnapInfo[];
};

/**
 * GET /api/snaps/{clothesId}
 * 선택한 의류에 대응되는 스냅 목록을 조회합니다.
 */
export const getSnaps = async (
    clothesId: number
): Promise<SnapsResponse> => {
    const { data } = await api.get<SnapsResponse>(`/snaps/${clothesId}`);

    // 응답 데이터의 snapId를 string으로 강제 변환
    const normalizedData: SnapsResponse = {
        ...data,
        snaps: data.snaps.map(snap => ({
            ...snap,
            snapId: String(snap.snapId), // 안전하게 string 변환
        })),
    };

    return normalizedData;
};

// --- Discover API Types ---

export interface DiscoverOutfitItem {
    musinsaProductId: number;
    musinsaProductName: string;
    musinsaBrand: string; // Added: 브랜드명
    musinsaPrice: number; // Added: 가격
    musinsaImageUrl: string; // 카드 이미지로 사용
    categoryId: number;
    parentCategoryId: number; // 그룹핑 기준
    matchedClothes: {
        clothesId: number;
        ownerId: number; // Added: 소유자 ID
        imageUrl: string;
        productName: string; // Added: 내 옷 이름
        price: number; // Added: 내 옷 가격
        similarityScore: number; // Badge
    } | null;
}

export interface DiscoverOutfit {
    snapId: string; // Long -> String
    snapImageUrl: string;
    items: DiscoverOutfitItem[];
    totalItemCount: number; // "N개 아이템"
    totalSimilarityScore: number;
}

export interface DiscoverResponse {
    outfits: DiscoverOutfit[];
    totalOutfits: number;
}

/**
 * GET /api/snaps/outfits/discover
 * 홈 탭에서 보여줄 추천 스냅 및 코디 목록을 조회합니다.
 */
export const getDiscoverOutfits = async (): Promise<DiscoverResponse> => {
    const { data } = await api.get<DiscoverResponse>('/snaps/outfits/discover', {
        timeout: 60000
    });

    return {
        ...data,
        outfits: data.outfits.map(o => ({
            ...o,
            snapId: String(o.snapId)
        })),
    };
};
