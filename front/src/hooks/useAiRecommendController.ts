import { useState, useCallback, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getSnaps, type SnapsResponse } from "@/api/snaps";
import { getUsed, type UsedNormalized } from "@/api/used";
import { normalizeUsedResponse, processSeedItemReordering } from "@/utils/snapUtils";
import { getClothesDetailApi } from "@/api/clothes";

/**
 * AI 추천 결과 상태 타입
 */
export type RecommendStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

/**
 * AI 추천 모드 상태 타입
 */
export type AiRecommendState = {
    // 모드
    isAiMode: boolean;

    // 의류 선택
    selectedClothesId: number | null;

    // Seed item 정보
    seedClothesId: number | null;
    seedMajorCategory: string | null;
    seedItemData: any | null; // Seed item의 전체 데이터

    // snaps
    isLoadingSnaps: boolean;
    snapsError: string | null;
    snapsResponse: SnapsResponse | null;
    snapsLoadedForClothesId: number | null;

    // 모달
    isModalOpen: boolean;

    // snap 선택
    selectedSnapId: string | null;

    // used 매핑
    isLoadingUsed: boolean;
    usedError: string | null;
    used: UsedNormalized;
    usedStatus: RecommendStatus;

    // 가상피팅 선택 상태 (카테고리별 clothesId)
    selectedByCategory: Map<string, number>;
};

// ⚡️ Module-level Cache (Global in SPA Session)
const aiRecommendCache = {
    snaps: new Map<number, SnapsResponse>(),
    used: new Map<string, UsedNormalized>(),
};

/**
 * AI 추천 모드 컨트롤러 훅
 */
export const useAiRecommendController = (currentUserId?: number) => {
    // URL Query Sync
    const [searchParams, setSearchParams] = useSearchParams();

    const [state, setState] = useState<AiRecommendState>({
        isAiMode: false,
        selectedClothesId: null,
        seedClothesId: null,
        seedMajorCategory: null,
        seedItemData: null,
        isLoadingSnaps: false,
        snapsError: null,
        snapsResponse: null,
        snapsLoadedForClothesId: null,
        isModalOpen: false,
        selectedSnapId: null,
        isLoadingUsed: false,
        usedError: null,
        used: [],
        usedStatus: 'idle',
        selectedByCategory: new Map(),
    });

    const requestIdRef = useRef(0);

    /**
     * 의류 선택 시 - 스냅 목록 로딩 + 캐싱
     */
    const handleClothesSelect = useCallback(async (clothesId: number, keepSelection = false) => {
        if (!clothesId) return;

        // A. Cache Check
        const cachedSnaps = aiRecommendCache.snaps.get(clothesId);
        if (cachedSnaps) {
            console.log(`[AI] Cache Hit (Snaps): ${clothesId}`);
            setState(prev => ({
                ...prev,
                selectedClothesId: clothesId,
                isLoadingSnaps: false,
                snapsResponse: cachedSnaps,
                snapsLoadedForClothesId: clothesId,
                snapsError: null,
                selectedSnapId: keepSelection ? prev.selectedSnapId : null,
            }));
            return;
        }

        // B. Fetch
        const reqSeq = Date.now();
        console.log(`[AI] fetch snaps start: clothesId=${clothesId} seq=${reqSeq}`);

        setState((prev) => ({
            ...prev,
            selectedClothesId: clothesId,
            isLoadingSnaps: true,
            snapsError: null,
            snapsResponse: null,
        }));

        try {
            const response = await getSnaps(clothesId);
            console.log(`[AI] fetch snaps done: clothesId=${clothesId} count=${response.snaps.length} seq=${reqSeq}`);

            const sortedSnaps = [...response.snaps].sort((a, b) =>
                String(a.snapId).localeCompare(String(b.snapId))
            );
            const sortedResponse = { ...response, snaps: sortedSnaps };

            // Save Cache
            aiRecommendCache.snaps.set(clothesId, sortedResponse);

            setState((prev) => ({
                ...prev,
                isLoadingSnaps: false,
                snapsResponse: sortedResponse,
                snapsLoadedForClothesId: clothesId,
                selectedSnapId: keepSelection ? prev.selectedSnapId : null,
            }));

        } catch (error) {
            console.error(`[AI] fetch snaps error: ${error}`);
            setState((prev) => ({
                ...prev,
                isLoadingSnaps: false,
                snapsError: "스냅을 불러올 수 없습니다",
                snapsResponse: null,
                selectedSnapId: null,
            }));
        }
    }, []);

    /**
     * Used 매핑  로딩 + 캐싱
     */
    const loadUsedMapping = useCallback(
        async (snapId: string) => {
            const requestId = ++requestIdRef.current; // New Req ID

            // A. Cache Check
            const cachedUsed = aiRecommendCache.used.get(snapId);
            if (cachedUsed) {
                console.log(`[AI] Cache Hit (Used): ${snapId}`);
                if (requestId !== requestIdRef.current) return;

                // Apply seed reordering even for cached data
                let reordered = cachedUsed;
                if (state.seedClothesId && state.seedMajorCategory) {
                    reordered = processSeedItemReordering(
                        cachedUsed,
                        state.seedClothesId,
                        state.seedMajorCategory,
                        state.seedItemData
                    );
                }

                setState((prev) => ({
                    ...prev,
                    isLoadingUsed: false,
                    usedStatus: reordered.length > 0 ? 'success' : 'empty',
                    used: reordered,
                    usedError: null,
                }));
                return;
            }

            // B. Fetch
            console.log(`[AI] fetch used start: snapId=${snapId} seq=${requestId}`);
            setState((prev) => ({
                ...prev,
                isLoadingUsed: true,
                usedStatus: 'loading',
                usedError: null,
            }));

            try {
                const response = await getUsed(snapId);

                if (requestId !== requestIdRef.current) {
                    console.log(`[AI] fetch used ignored (stale): seq=${requestId}`);
                    return;
                }

                let normalized = normalizeUsedResponse(response, currentUserId);
                console.log(`[AI] fetch used done: snapId=${snapId} items=${normalized.length} seq=${requestId}`);

                // Apply seed reordering
                if (state.seedClothesId && state.seedMajorCategory) {
                    normalized = processSeedItemReordering(
                        normalized,
                        state.seedClothesId,
                        state.seedMajorCategory,
                        state.seedItemData
                    );
                    console.log(`[AI] Seed reordering applied: seedClothesId=${state.seedClothesId} category=${state.seedMajorCategory}`);
                }

                aiRecommendCache.used.set(snapId, normalized);

                setState((prev) => ({
                    ...prev,
                    isLoadingUsed: false,
                    usedStatus: normalized.length > 0 ? 'success' : 'empty',
                    used: normalized,
                }));

            } catch (error) {
                if (requestId !== requestIdRef.current) return;
                console.error(`[AI] fetch used error: ${error}`);
                setState((prev) => ({
                    ...prev,
                    isLoadingUsed: false,
                    usedStatus: 'error',
                    usedError: "추천 상품을 불러올 수 없습니다",
                    used: [],
                }));
            }
        },
        [currentUserId, state.seedClothesId, state.seedMajorCategory, state.seedItemData]
    );

    /**
     * 1️⃣ URL Query Sync Effect (Reset Session Logic)
     */
    useEffect(() => {
        const isAiOpen = searchParams.get('aiRecommend') === '1';
        const paramClothesId = searchParams.get('clothesId');
        const paramSnapId = searchParams.get('snapId');

        // [CASE 1] Close
        if (!isAiOpen) {
            if (state.isModalOpen) {
                console.log(`[AI] URL Sync: Closing modal`);
                requestIdRef.current++; // Invalidate requests
                setState(prev => ({
                    ...prev,
                    isModalOpen: false,
                    used: [],
                    usedStatus: 'idle',
                    usedError: null,
                    selectedSnapId: null,
                }));
            }
            return;
        }

        // [CASE 2] Open / Sync
        if (paramClothesId) {
            const clothesId = Number(paramClothesId);

            setState(prev => {
                // 옷이 변경된 경우 -> 세션 리셋
                if (prev.selectedClothesId !== clothesId) {
                    console.log(`[AI] Session Changed: ${prev.selectedClothesId} -> ${clothesId}`);
                    // 캐시 있으면 즉시 로드, 없으면 초기화
                    const cachedSnaps = aiRecommendCache.snaps.get(clothesId);

                    return {
                        ...prev,
                        isModalOpen: true,
                        selectedClothesId: clothesId,
                        selectedSnapId: paramSnapId || null,

                        snapsResponse: cachedSnaps || null,
                        snapsLoadedForClothesId: cachedSnaps ? clothesId : null,

                        used: [],
                        usedStatus: 'idle',
                        isLoadingUsed: false,

                        // 캐시가 없으면 로딩중으로 표시
                        isLoadingSnaps: !cachedSnaps,
                        snapsError: null,
                    };
                }

                // 옷이 같은 경우
                if (prev.isModalOpen && prev.selectedSnapId === (paramSnapId || prev.selectedSnapId)) {
                    return prev;
                }

                return {
                    ...prev,
                    isModalOpen: true,
                    selectedClothesId: clothesId,
                    selectedSnapId: paramSnapId || prev.selectedSnapId,
                };
            });

            // Fetch Check
            // handleClothesSelect가 캐시 체크 및 Fetch 수행
            if (clothesId) {
                handleClothesSelect(clothesId, true);
            }
        }
    }, [searchParams, state.isModalOpen, state.selectedClothesId, state.selectedSnapId, handleClothesSelect]);


    /**
     * 2️⃣ Auto Select Logic
     */
    useEffect(() => {
        if (state.isModalOpen && state.snapsResponse && !state.selectedSnapId) {
            const paramSnapId = searchParams.get('snapId');
            if (paramSnapId) {
                setState(prev => ({ ...prev, selectedSnapId: paramSnapId }));
            } else {
                const firstSnapId = state.snapsResponse.snaps[0]?.snapId;
                if (firstSnapId) {
                    console.log(`[AI] auto select snap: clothesId=${state.selectedClothesId} selectedSnapId=${firstSnapId}`);
                    setSearchParams(prev => {
                        prev.set('snapId', firstSnapId);
                        return prev;
                    }, { replace: true });
                }
            }
        }
    }, [state.isModalOpen, state.snapsResponse, state.selectedSnapId, searchParams, setSearchParams]);

    /**
     * 3️⃣ Fetch Used
     */
    useEffect(() => {
        if (state.isModalOpen && state.selectedSnapId) {
            loadUsedMapping(state.selectedSnapId);
        }
    }, [state.isModalOpen, state.selectedSnapId, loadUsedMapping]);


    /**
     * Execute AI Recommend
     * [FIX] 파라미터로 clothesId 반드시 수신
     */
    const handleExecuteAiRecommend = useCallback(async (clothesId: number) => {
        if (!clothesId) {
            console.error("[AI] Execute Failed: No clothesId provided");
            return;
        }

        console.log(`[AI] click execute: clickedClothesId=${clothesId} prevActiveClothesId=${state.selectedClothesId}`);

        // Fetch seed item info to get majorCategory
        let seedMajorCategory: string | null = null;
        let seedItemData: any = null;

        try {
            const clothesDetail = await getClothesDetailApi(clothesId);
            seedMajorCategory = clothesDetail.majorCategory;

            // Seed item 데이터를 RecommendedClothes 형식으로 변환
            seedItemData = {
                clothesId: clothesId,
                ownerId: clothesDetail.ownerId || 0,
                similarityScore: 1.0, // Seed item은 100% 유사
                price: clothesDetail.price || null,
                imageUrl: clothesDetail.thumbnail,
                productName: clothesDetail.productName,
                majorCategoryId: 0, // 임시 ID
                majorCategoryName: clothesDetail.majorCategory,
                isMine: currentUserId ? clothesDetail.ownerId === currentUserId : false,
            };

            console.log(`[AI] Seed item data loaded: ${seedMajorCategory}`, seedItemData);
        } catch (error) {
            console.error("[AI] Failed to fetch seed clothes detail", error);
            // Continue anyway, category sorting will be skipped
        }

        // Optimistic cache check
        const cachedSnaps = aiRecommendCache.snaps.get(clothesId);
        let initialSnapId: string | null = null;

        // 현재 선택된 옷과 실행하려는 옷이 같고, 선택된 스냅이 있다면 유지
        if (state.selectedClothesId === clothesId && state.selectedSnapId) {
            initialSnapId = state.selectedSnapId;
        } else if (cachedSnaps) {
            initialSnapId = cachedSnaps.snaps[0]?.snapId;
        }

        console.log(`[AI] Execute -> Push URL (Clothes: ${clothesId}, InitialSnap: ${initialSnapId}, SeedCategory: ${seedMajorCategory})`);

        // Update state with seed info
        setState(prev => ({
            ...prev,
            seedClothesId: clothesId,
            seedMajorCategory,
            seedItemData,
            selectedByCategory: seedMajorCategory ? new Map([[seedMajorCategory, clothesId]]) : new Map(),
        }));

        setSearchParams(prev => {
            prev.set('aiRecommend', '1');
            prev.set('clothesId', String(clothesId));
            if (initialSnapId) prev.set('snapId', initialSnapId);
            else prev.delete('snapId');
            return prev;
        }, { replace: false });

    }, [state.selectedClothesId, state.selectedSnapId, setSearchParams, currentUserId]);


    /**
     * Event Handlers
     */
    const handleSnapSelect = useCallback((snapId: string) => {
        setSearchParams(prev => {
            prev.set('snapId', snapId);
            return prev;
        }, { replace: true });
    }, [setSearchParams]);

    const handleCloseModal = useCallback(() => {
        setSearchParams(prev => {
            prev.delete('aiRecommend');
            prev.delete('clothesId');
            prev.delete('snapId');
            return prev;
        }, { replace: true });
    }, [setSearchParams]);

    const retryLoadSnaps = useCallback(() => {
        const cId = state.selectedClothesId || Number(searchParams.get('clothesId'));
        if (cId) handleClothesSelect(cId, true);
    }, [state.selectedClothesId, searchParams, handleClothesSelect]);

    const retryLoadUsed = useCallback(() => {
        if (state.selectedSnapId) loadUsedMapping(state.selectedSnapId);
    }, [state.selectedSnapId, loadUsedMapping]);

    /**
     * 가상피팅 아이템 선택 토글
     * 카테고리별로 1개만 선택 가능
     */
    const toggleVirtualFittingSelection = useCallback((category: string, clothesId: number) => {
        setState(prev => {
            const newSelection = new Map(prev.selectedByCategory);
            const currentSelected = newSelection.get(category);

            if (currentSelected === clothesId) {
                // 같은 아이템 클릭 시 선택 해제
                newSelection.delete(category);
            } else {
                // 다른 아이템 선택 (기존 선택 덮어쓰기)
                newSelection.set(category, clothesId);
            }

            return {
                ...prev,
                selectedByCategory: newSelection,
            };
        });
    }, []);

    /**
     * 선택된 가상피팅 아이템 목록 가져오기
     */
    const getSelectedVirtualFittingItems = useCallback(() => {
        return Array.from(state.selectedByCategory.values());
    }, [state.selectedByCategory]);

    /**
     * 특정 카테고리의 선택 상태 확인
     */
    const isSelectedInCategory = useCallback((category: string, clothesId: number) => {
        return state.selectedByCategory.get(category) === clothesId;
    }, [state.selectedByCategory]);

    const enterAiMode = useCallback(() => {
        setState((prev) => ({ ...prev, isAiMode: true }));
    }, []);

    const cancelAiMode = useCallback(() => {
        requestIdRef.current++;
        setSearchParams(prev => {
            prev.delete('aiRecommend');
            prev.delete('clothesId');
            prev.delete('snapId');
            return prev;
        }, { replace: true });

        // Reset all state on cancel
        setState({
            isAiMode: false,
            selectedClothesId: null,
            seedClothesId: null,
            seedMajorCategory: null,
            seedItemData: null,
            isLoadingSnaps: false,
            snapsError: null,
            snapsResponse: null,
            snapsLoadedForClothesId: null,
            isModalOpen: false,
            selectedSnapId: null,
            isLoadingUsed: false,
            usedError: null,
            used: [],
            usedStatus: 'idle',
            selectedByCategory: new Map(),
        });
    }, [setSearchParams]);

    return {
        state,
        handleClothesSelect,
        handleExecuteAiRecommend,
        handleSnapSelect,
        handleCloseModal,
        enterAiMode,
        cancelAiMode,
        retryLoadSnaps,
        retryLoadUsed,
        toggleVirtualFittingSelection,
        getSelectedVirtualFittingItems,
        isSelectedInCategory,
    };
};
