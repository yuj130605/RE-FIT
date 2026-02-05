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

    // 카테고리 우선순위 정렬 (아우터 -> 상의 -> 원피스/스커트 -> 바지 -> 신발)
    const DISPLAY_ORDER: Record<number, number> = {
        6: 1, // 아우터
        3: 2, // 상의
        7: 3, // 원피스/스커트
        2: 4, // 바지
        5: 5, // 신발
    };

    result.sort((a, b) => {
        const orderA = DISPLAY_ORDER[a.categoryId] || 99;
        const orderB = DISPLAY_ORDER[b.categoryId] || 99;

        if (orderA !== orderB) {
            return orderA - orderB;
        }
        // Secondary sort: Category ID ascending
        return a.categoryId - b.categoryId;
    });

    return result;
}

/**
 * Seed item 기준으로 추천 데이터 재정렬 및 처리
 * 1) Seed 카테고리 섹션을 최상단으로 이동
 * 2) Seed item을 해당 카테고리의 첫 번째 카드로 고정 (중복 제거)
 * 3) Seed item이 추천 결과에 없으면 seedItemData를 이용하여 강제로 첫 카드에 추가
 */
export function processSeedItemReordering(
    normalized: UsedNormalized,
    seedClothesId: number,
    seedMajorCategory: string,
    seedItemData?: any // Seed item의 실제 데이터 (추천 결과에 없을 경우 대비)
): UsedNormalized {
    if (!seedMajorCategory) {
        // Seed 카테고리 정보가 없으면 원본 반환
        return normalized;
    }

    // 1) Seed 카테고리 섹션 찾기
    let seedSectionIndex = normalized.findIndex(
        (section) => section.categoryName === seedMajorCategory
    );

    let seedSection;
    let otherSections;

    if (seedSectionIndex === -1) {
        // Seed 카테고리가 추천 결과에 없으면 새로 생성
        console.log(`[snapUtils] Seed category "${seedMajorCategory}" not found in recommendations. Creating new section.`);

        seedSection = {
            categoryId: 0, // 임시 ID
            categoryName: seedMajorCategory,
            clothes: [],
        };
        otherSections = [...normalized];
    } else {
        // 2) Seed 카테고리 섹션 추출 (deep copy)
        seedSection = {
            ...normalized[seedSectionIndex],
            clothes: [...normalized[seedSectionIndex].clothes]
        };
        otherSections = normalized.filter((_, idx) => idx !== seedSectionIndex);
    }

    // 3) Seed item 중복 제거 (모든 섹션 대상)
    // Seed가 다른 카테고리에 잘못 들어가 있거나, 같은 카테고리에 중복된 경우 제거
    const cleanedOtherSections = otherSections.map(section => ({
        ...section,
        clothes: section.clothes.filter(c => c.clothesId !== seedClothesId)
    }));

    // Seed 카테고리 내부에서도 중복 제거
    seedSection.clothes = seedSection.clothes.filter(
        (cloth) => cloth.clothesId !== seedClothesId
    );

    // 4) Seed item을 맨 앞에 추가
    if (seedItemData) {
        // Seed item 데이터가 제공된 경우 사용
        seedSection.clothes.unshift(seedItemData);
        console.log(`[snapUtils] Seed item ${seedClothesId} prepended to category "${seedMajorCategory}"`);
    } else {
        // Seed item 데이터가 없으면 경고만 출력 (이 경우는 발생하지 않아야 함)
        console.warn(`[snapUtils] Seed item data not provided for ${seedClothesId}`);
    }

    // 5) Seed 카테고리 섹션을 최상단으로, 나머지는 기존 순서 유지
    return [seedSection, ...cleanedOtherSections];
}
