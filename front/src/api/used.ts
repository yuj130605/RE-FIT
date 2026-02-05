import { api } from "@/api/axios";

/**
 * 유저 옷 정보
 */
export type RecommendedClothes = {
    clothesId: number;
    ownerId: number;
    similarityScore: number;
    price: number | null;
    imageUrl: string;
    productName: string;
    majorCategoryId: number; // 대분류 카테고리 ID
    majorCategoryName: string; // 대분류 카테고리명
    musinsaItem?: {
        imageUrl: string;
        productName: string;
        brand: string;
        price: number;
    };
};

/**
 * 추천 아이템 (무신사 상품 단위)
 */
export type RecommendedItem = {
    musinsaProductId: number;
    replaceItems: RecommendedClothes[];
};

/**
 * 서버 응답 타입 (백엔드 UsedSnapResponseDto)
 * ⚠️ snapId는 string으로 처리
 */
export type UsedApiResponse = {
    snapId: string; // ⚠️ number → string
    recommendedItems: RecommendedItem[];
};

/**
 * 대분류 카테고리별로 그룹핑된 데이터 (프론트 내부용)
 */
export type CategorySection = {
    categoryId: number; // 대분류 카테고리 ID
    categoryName: string; // 대분류 카테고리명
    clothes: (RecommendedClothes & { isMine?: boolean })[];
};

/**
 * 정규화된 추천 데이터
 */
export type UsedNormalized = CategorySection[];

/**
 * GET /api/used/{snapId}
 * 스냅에 포함된 아이템에 대해 유사도 검색을 수행한 유저 옷 매핑을 조회합니다.
 * 
 * ⚠️ snapId는 string으로 전달 (encodeURIComponent 적용)
 */
export const getUsed = async (snapId: string): Promise<UsedApiResponse> => {
    // snapId를 안전하게 URL 인코딩
    const encodedSnapId = encodeURIComponent(snapId);
    const { data } = await api.get<UsedApiResponse>(`/used/${encodedSnapId}`, {
        timeout: 60000, // AI 추천은 오래 걸릴 수 있으므로 60초 대기
    });

    // 응답 데이터의 snapId를 string으로 강제 변환
    const normalizedData: UsedApiResponse = {
        ...data,
        snapId: String(data.snapId),
    };

    return normalizedData;
};
