import { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { getDiscoverOutfits } from '@/api/snaps';
import type { DiscoverResponse, SnapInfo } from '@/api/snaps';
import type { UsedNormalized, RecommendedClothes, CategorySection } from '@/api/used';

// 임시 카테고리 매핑 (백엔드 데이터에 이름이 없을 경우 대비)
const CATEGORY_MAP: Record<number, string> = {
    1: '아우터',
    2: '상의',
    3: '바지',
    4: '원피스/스커트',
    5: '신발',
    6: '가방',
    7: '모자',
    8: '소품'
};

const CATEGORY_NAME_TO_ID: Record<string, number> = Object.entries(CATEGORY_MAP).reduce((acc, [k, v]) => {
    acc[v] = Number(k);
    return acc;
}, {} as Record<string, number>);

// 전역 캐시 (모듈 레벨) - 뒤로가기 시 재사용 목적
let globalDiscoverCache: DiscoverResponse | null = null;

// --- Helpers (Outside component to be stable) ---
const parseSelectionFromUrl = (selParam: string | null): Map<string, number> => {
    const map = new Map<string, number>();
    if (!selParam) return map;

    selParam.split('|').forEach(pair => {
        const [catId, clothId] = pair.split(':');
        if (catId && clothId) {
            const catName = CATEGORY_MAP[Number(catId)];
            if (catName) {
                map.set(catName, Number(clothId));
            }
        }
    });
    return map;
};

const serializeSelectionToUrl = (map: Map<string, number>): string => {
    return Array.from(map.entries())
        .map(([catName, clothId]) => {
            const catId = CATEGORY_NAME_TO_ID[catName];
            return catId ? `${catId}:${clothId}` : null;
        })
        .filter(Boolean)
        .join('|');
};

export const useHomeDiscoverController = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    // UI State
    const [isModalOpen, setIsModalOpen] = useState(false);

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

    const updateUsedData = useCallback((snapId: string, data: DiscoverResponse) => {
        const outfit = data.outfits.find(o => String(o.snapId) === snapId);
        if (!outfit) {
            setUsed([]);
            return;
        }

        const groups = new Map<number, CategorySection>();

        outfit.items.forEach(item => {
            if (!item.matchedClothes) return;

            const catId = item.parentCategoryId;
            const catName = CATEGORY_MAP[catId] || `카테고리 ${catId}`;

            if (!groups.has(catId)) {
                groups.set(catId, {
                    categoryId: catId,
                    categoryName: catName,
                    clothes: []
                });
            }

            const cloth: RecommendedClothes = {
                clothesId: item.matchedClothes.clothesId,
                ownerId: 0,
                similarityScore: item.matchedClothes.similarityScore,
                price: null,
                imageUrl: item.musinsaImageUrl,
                productName: item.musinsaProductName,
                majorCategoryId: catId,
                majorCategoryName: catName,
            };

            groups.get(catId)?.clothes.push(cloth);
        });

        const normalized: UsedNormalized = Array.from(groups.values());
        setUsed(normalized);
    }, []);

    const applyResponse = useCallback((response: DiscoverResponse, paramId: string | null) => {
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
            updateUsedData(targetId, response);

            // URL에 ID가 없으면 기본값으로 채워줌 (replace)
            if (!paramId) {
                setSearchParams(prev => {
                    const next = new URLSearchParams(prev);
                    // 무한 렌더 방지 체크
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
        const isAiOpen = searchParams.get('aiRecommend') === '1';
        const paramSnapId = searchParams.get('snapId');
        const paramSel = searchParams.get('sel');

        const loadData = async () => {
            // 1. Check Global Cache
            if (globalDiscoverCache) {
                applyResponse(globalDiscoverCache, paramSnapId);
                return;
            }

            // 2. Fetch
            setIsLoadingSnaps(true);
            try {
                const response = await getDiscoverOutfits();
                globalDiscoverCache = response; // Cache Store
                applyResponse(response, paramSnapId);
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
                        updateUsedData(paramSnapId, discoverDataRef.current);
                    }
                }
            } else {
                // 이미 열려 있음 -> ID 동기화
                if (paramSnapId && paramSnapId !== selectedSnapId && discoverDataRef.current) {
                    setSelectedSnapId(paramSnapId);
                    updateUsedData(paramSnapId, discoverDataRef.current);
                }
            }

            // 선택 상태 동기화 (Selection)
            if (paramSel) {
                const parsed = parseSelectionFromUrl(paramSel);
                const currentSelStr = serializeSelectionToUrl(selectedByCategory);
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
    }, [searchParams, isModalOpen, selectedSnapId, updateUsedData, selectedByCategory, applyResponse]);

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

        const selStr = serializeSelectionToUrl(nextMap);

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

    }, [selectedByCategory, setSearchParams]);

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
