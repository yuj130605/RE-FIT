import { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useSelector } from 'react-redux';
import type { RootState } from '@/store';
import { getUsed } from '@/api/used';
import { getDiscoverOutfits } from '@/api/snaps';
import { getCategoriesApi } from '@/api/metadata';
import type { DiscoverResponse, SnapInfo } from '@/api/snaps';
import type { UsedNormalized, RecommendedClothes, CategorySection } from '@/api/used';

// 전역 캐시 (모듈 레벨) - 뒤로가기 시 재사용 목적
let globalDiscoverCache: DiscoverResponse | null = null;

// --- Helpers ---
const parseSelectionFromUrl = (selParam: string | null, categoryMap: Record<number, string>): Map<string, number> => {
    const map = new Map<string, number>();
    if (!selParam) return map;

    selParam.split('|').forEach(pair => {
        const [catId, clothId] = pair.split(':');
        if (catId && clothId) {
            const catName = categoryMap[Number(catId)];
            if (catName) {
                map.set(catName, Number(clothId));
            }
        }
    });
    return map;
};

const serializeSelectionToUrl = (map: Map<string, number>, categoryNameToId: Record<string, number>): string => {
    return Array.from(map.entries())
        .map(([catName, clothId]) => {
            const catId = categoryNameToId[catName];
            return catId ? `${catId}:${clothId}` : null;
        })
        .filter(Boolean)
        .join('|');
};

export const useHomeDiscoverController = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const currentUserId = useSelector((state: RootState) => state.auth.userId);

    // UI State
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Categories
    const [categoryMap, setCategoryMap] = useState<Record<number, string>>({});
    const [categoryNameToId, setCategoryNameToId] = useState<Record<string, number>>({});
    const [isCategoriesLoaded, setIsCategoriesLoaded] = useState(false);

    // Snaps Data
    const [snaps, setSnaps] = useState<SnapInfo[]>([]);
    const [selectedSnapId, setSelectedSnapId] = useState<string | null>(null);
    const [isLoadingSnaps, setIsLoadingSnaps] = useState(false);
    const [snapsError, setSnapsError] = useState<string | null>(null);

    // Used Data
    const [used, setUsed] = useState<UsedNormalized>([]);
    const discoverDataRef = useRef<DiscoverResponse | null>(null);

    // 가상피팅 선택 상태
    const [selectedByCategory, setSelectedByCategory] = useState<Map<string, number>>(new Map());

    // Load Categories
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const cats = await getCategoriesApi();
                const map: Record<number, string> = {};
                const nameToId: Record<string, number> = {};
                cats.forEach(c => {
                    map[c.id] = c.name;
                    nameToId[c.name] = c.id;
                });
                setCategoryMap(map);
                setCategoryNameToId(nameToId);
                setIsCategoriesLoaded(true);
            } catch (e) {
                console.error("Failed to load categories", e);
            }
        };
        fetchCategories();
    }, []);

    const updateUsedData = useCallback((snapId: string, data: DiscoverResponse, currentCategoryMap: Record<number, string>) => {
        const outfit = data.outfits.find(o => String(o.snapId) === snapId);
        if (!outfit) {
            setUsed([]);
            return;
        }

        const groups = new Map<number, CategorySection>();

        outfit.items.forEach(item => {
            if (!item.matchedClothes) return;

            const catId = item.parentCategoryId;
            const catName = currentCategoryMap[catId] || `카테고리 ${catId}`;

            if (!groups.has(catId)) {
                groups.set(catId, {
                    categoryId: catId,
                    categoryName: catName,
                    clothes: []
                });
            }

            const group = groups.get(catId)!;

            const cloth: RecommendedClothes & { isMine?: boolean } = {
                clothesId: item.matchedClothes!.clothesId,
                ownerId: item.matchedClothes!.ownerId,
                similarityScore: item.matchedClothes!.similarityScore,
                price: item.matchedClothes!.price,
                imageUrl: item.matchedClothes!.imageUrl, // 유저 옷 이미지
                productName: item.matchedClothes!.productName || '내 옷',
                majorCategoryId: catId,
                majorCategoryName: catName,
                musinsaItem: {
                    imageUrl: item.musinsaImageUrl,
                    productName: item.musinsaProductName,
                    brand: item.musinsaBrand,
                    price: item.musinsaPrice
                },
                isMine: currentUserId ? (item.matchedClothes!.ownerId === currentUserId) : false
            };

            group.clothes.push(cloth);

        });

        // Sort by similarity score (descending)
        groups.forEach(group => {
            group.clothes.sort((a, b) => b.similarityScore - a.similarityScore);
        });

        // Logical display order: Outer(6) -> Top(3) -> Skirt/OneResource(7) -> Bottom(2)
        const DISPLAY_ORDER: Record<number, number> = {
            6: 1, // 아우터
            3: 2, // 상의
            7: 3, // 원피스/스커트
            2: 4,  // 바지
            5: 5, // Shoes
        };

        const normalized: UsedNormalized = Array.from(groups.values())
            .sort((a, b) => {
                const orderA = DISPLAY_ORDER[a.categoryId] || 99;
                const orderB = DISPLAY_ORDER[b.categoryId] || 99;

                if (orderA !== orderB) {
                    return orderA - orderB;
                }
                // Secondary sort: Category ID ascending
                return a.categoryId - b.categoryId;
            });
        setUsed(normalized);
    }, [currentUserId]);

    const applyResponse = useCallback((response: DiscoverResponse, paramId: string | null, currentCategoryMap: Record<number, string>) => {
        discoverDataRef.current = response;

        const snapInfos: SnapInfo[] = response.outfits.map(o => ({
            snapId: String(o.snapId),
            snapThumbnailUrl: o.snapImageUrl,
            musinsaProducts: [],
            totalItemCount: o.totalItemCount
        }));
        setSnaps(snapInfos);

        const targetId = paramId || (snapInfos.length > 0 ? snapInfos[0].snapId : null);

        if (targetId) {
            setSelectedSnapId(targetId);
            updateUsedData(targetId, response, currentCategoryMap);

            // URL에 ID가 없으면 기본값으로 채워줌 (replace)
            if (!paramId) {
                setSearchParams(prev => {
                    const next = new URLSearchParams(prev);
                    if (next.get('snapId') !== targetId) {
                        next.set('snapId', targetId);
                        return next;
                    }
                    return prev;
                }, { replace: true });
            }
        }
    }, [updateUsedData, setSearchParams]);

    // --- Main Effect (URL -> State) ---
    useEffect(() => {
        if (!isCategoriesLoaded) return; // Wait for categories

        const isAiOpen = searchParams.get('aiRecommend') === '1';
        const paramSnapId = searchParams.get('snapId');
        const paramSel = searchParams.get('sel');

        const loadData = async () => {
            // 1. Check Global Cache
            if (globalDiscoverCache) {
                applyResponse(globalDiscoverCache, paramSnapId, categoryMap);
                return;
            }

            // 2. Fetch
            setIsLoadingSnaps(true);
            try {
                // 1) Snap 리스트 가져오기
                const response = await getDiscoverOutfits();

                // 2) 각 Snap에 대해 Used(매핑) 정보 병렬 호출
                //    실패한 Snap이 있어도 전체 로직이 죽지 않도록 내부 try-catch 처리
                const usedPromises = response.outfits.map(async (outfit) => {
                    try {
                        const usedRes = await getUsed(outfit.snapId);
                        return { snapId: outfit.snapId, data: usedRes, success: true };
                    } catch (err) {
                        console.error(`Failed to load used for snap ${outfit.snapId}`, err);
                        return { snapId: outfit.snapId, success: false };
                    }
                });

                const usedResults = await Promise.all(usedPromises);

                // 3) 가져온 Used 정보를 response.outfits 구조에 병합
                usedResults.forEach((res) => {
                    if (!res.success || !res.data) return;

                    const targetOutfit = response.outfits.find(o => String(o.snapId) === String(res.snapId));
                    if (!targetOutfit) return;

                    // recommendedItems: [{ musinsaProductId, replaceItems: [...] }, ...]
                    res.data.recommendedItems.forEach((recItem) => {
                        const targetItem = targetOutfit.items.find(i => i.musinsaProductId === recItem.musinsaProductId);

                        // replaceItems가 있고 첫 번째 아이템이 존재할 경우 매핑
                        if (targetItem && recItem.replaceItems && recItem.replaceItems.length > 0) {
                            // 점수가 가장 높은 0번 인덱스 사용 (백엔드 정렬 가정)
                            const bestMatch = recItem.replaceItems[0];

                            targetItem.matchedClothes = {
                                clothesId: bestMatch.clothesId,
                                ownerId: bestMatch.ownerId,
                                imageUrl: bestMatch.imageUrl,
                                productName: bestMatch.productName,
                                price: bestMatch.price || 0,
                                similarityScore: bestMatch.similarityScore
                            };
                        }
                    });
                });

                globalDiscoverCache = response; // Cache Store
                applyResponse(response, paramSnapId, categoryMap);
            } catch (e) {
                console.error(e);
                setSnapsError("추천 스냅을 불러올 수 없습니다.");
            } finally {
                setIsLoadingSnaps(false);
            }
        };

        if (isAiOpen) {
            if (!isModalOpen) {
                // Open Modal
                setIsModalOpen(true);

                // 데이터 로드 필요 여부 확인
                if (!discoverDataRef.current) {
                    loadData();
                } else {
                    // 이미 로드된 상태 (Ref 있음) -> ID만 동기화
                    if (paramSnapId && paramSnapId !== selectedSnapId) {
                        setSelectedSnapId(paramSnapId);
                        updateUsedData(paramSnapId, discoverDataRef.current, categoryMap);
                    }
                }
            } else {
                // 이미 열려 있음 -> ID 동기화
                if (paramSnapId && paramSnapId !== selectedSnapId && discoverDataRef.current) {
                    setSelectedSnapId(paramSnapId);
                    updateUsedData(paramSnapId, discoverDataRef.current, categoryMap);
                }
            }

            // 선택 상태 동기화 (Selection)
            if (paramSel) {
                const parsed = parseSelectionFromUrl(paramSel, categoryMap);
                const currentSelStr = serializeSelectionToUrl(selectedByCategory, categoryNameToId);
                if (currentSelStr !== paramSel) {
                    setSelectedByCategory(parsed);
                }
            } else if (selectedByCategory.size > 0 && !paramSel) {
                setSelectedByCategory(new Map());
            }

        } else {
            // Close Modal
            if (isModalOpen) {
                setIsModalOpen(false);
                setSnaps([]);
                setUsed([]);
                setSelectedSnapId(null);
                setSelectedByCategory(new Map());
                discoverDataRef.current = null;
            }
        }
    }, [searchParams, isModalOpen, selectedSnapId, updateUsedData, selectedByCategory, applyResponse, categoryMap, categoryNameToId, isCategoriesLoaded]);

    const openModal = useCallback(() => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            if (next.get('aiRecommend') !== '1') {
                next.set('aiRecommend', '1');
                return next;
            }
            return prev;
        });
    }, [setSearchParams]);

    const closeModal = useCallback(() => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.delete('aiRecommend');
            next.delete('snapId');
            next.delete('sel');
            return next;
        });
    }, [setSearchParams]);

    const handleSnapSelect = useCallback((snapId: string) => {
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            if (next.get('snapId') !== snapId) {
                next.set('snapId', snapId);
                return next;
            }
            return prev;
        }, { replace: true });
    }, [setSearchParams]);

    const handlePinClick = useCallback((categoryName: string, clothesId: number) => {
        const nextMap = new Map(selectedByCategory);
        if (nextMap.get(categoryName) === clothesId) {
            nextMap.delete(categoryName);
        } else {
            nextMap.set(categoryName, clothesId);
        }

        const selStr = serializeSelectionToUrl(nextMap, categoryNameToId);

        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            const currentSelParam = next.get('sel');
            if (selStr) {
                if (currentSelParam !== selStr) {
                    next.set('sel', selStr);
                    return next;
                }
            } else {
                if (currentSelParam) {
                    next.delete('sel');
                    return next;
                }
            }
            return prev;
        }, { replace: true });

        // Optimistic update
        setSelectedByCategory(nextMap);

    }, [selectedByCategory, setSearchParams, categoryNameToId]);

    const isSelected = useCallback((categoryName: string, clothesId: number) => {
        return selectedByCategory.get(categoryName) === clothesId;
    }, [selectedByCategory]);

    const handleStartVirtualFitting = useCallback(() => {
        if (selectedByCategory.size === 0) {
            alert("최소 1개 이상의 아이템을 선택해주세요.");
            return;
        }

        const params = new URLSearchParams();
        selectedByCategory.forEach((clothesId, categoryName) => {
            const val = String(clothesId);
            if (categoryName.includes('상')) params.set('topId', val);
            else if (categoryName.includes('바지')) params.set('bottomId', val);
            else if (categoryName.includes('스커트') || categoryName.includes('원피스')) params.set('onepieceId', val);
            else if (categoryName.includes('신발')) params.set('shoesId', val);
            else if (categoryName.includes('모자') || categoryName.includes('소품')) params.set('accId', val);
            else if (categoryName.includes('가방')) params.set('bagId', val);
            else if (categoryName.includes('아우터')) params.set('outerId', val);
        });

        navigate(`/virtual-fitting?${params.toString()}`);
    }, [selectedByCategory, navigate]);

    return {
        isModalOpen,
        openModal,
        onClose: closeModal,

        snaps,
        selectedSnapId,
        onSnapSelect: handleSnapSelect,
        isLoadingSnaps,
        snapsError,
        onRetrySnaps: openModal,

        used,
        isLoadingUsed: false,
        usedStatus: (used.length > 0 ? 'success' : 'empty') as any,
        usedError: null,
        onRetryUsed: undefined,

        onPinClick: handlePinClick,
        isSelected,
        selectedCount: selectedByCategory.size,
        onStartVirtualFitting: handleStartVirtualFitting,
    };
};
