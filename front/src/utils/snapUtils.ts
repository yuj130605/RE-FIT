import type { UsedApiResponse, UsedNormalized } from "@/api/used";

/**
 * usedResponse를 대분류 카테고리 기준으로 그룹핑
 * 백엔드에서 majorCategoryId, majorCategoryName을 제공하므로 간단하게 처리 가능
 */
export function normalizeUsedResponse(
    usedResponse: UsedApiResponse,
    currentUserId?: number
): UsedNormalized {
    // majorCategoryId -> CategorySection 매핑
    const categoryMap = new Map<number, { name: string; clothes: any[] }>();

    usedResponse.recommendedItems.forEach((item) => {
        item.replaceItems.forEach((cloth) => {
            const { majorCategoryId, majorCategoryName } = cloth;

            if (!categoryMap.has(majorCategoryId)) {
                categoryMap.set(majorCategoryId, {
                    name: majorCategoryName,
                    clothes: [],
                });
            }

            // isMine 플래그 추가
            const enrichedCloth = {
                ...cloth,
                isMine: currentUserId ? cloth.ownerId === currentUserId : false,
            };

            categoryMap.get(majorCategoryId)!.clothes.push(enrichedCloth);
        });
    });

    // Map을 배열로 변환
    const result: UsedNormalized = Array.from(categoryMap.entries()).map(
        ([categoryId, { name, clothes }]) => ({
            categoryId,
            categoryName: name,
            clothes,
        })
    );

    // 카테고리 ID 순으로 정렬 (옵션)
    result.sort((a, b) => a.categoryId - b.categoryId);

    return result;
}
