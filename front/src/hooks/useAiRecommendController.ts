import { useState, useCallback, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { getSnaps, type SnapsResponse } from "@/api/snaps";
import { getUsed, type UsedNormalized } from "@/api/used";
import { normalizeUsedResponse } from "@/utils/snapUtils";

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
     * Used 매핑 로딩 + 캐싱
     */
    const loadUsedMapping = useCallback(
        async (snapId: string) => {
            const requestId = ++requestIdRef.current; // New Req ID

            // A. Cache Check
            const cachedUsed = aiRecommendCache.used.get(snapId);
            if (cachedUsed) {
                console.log(`[AI] Cache Hit (Used): ${snapId}`);
                if (requestId !== requestIdRef.current) return;

                setState((prev) => ({
                    ...prev,
                    isLoadingUsed: false,
                    usedStatus: cachedUsed.length > 0 ? 'success' : 'empty',
                    used: cachedUsed,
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

                const normalized = normalizeUsedResponse(response, currentUserId);
                console.log(`[AI] fetch used done: snapId=${snapId} items=${normalized.length} seq=${requestId}`);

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
        [currentUserId]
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
    const handleExecuteAiRecommend = useCallback((clothesId: number) => {
        if (!clothesId) {
            console.error("[AI] Execute Failed: No clothesId provided");
            return;
        }

        console.log(`[AI] click execute: clickedClothesId=${clothesId} prevActiveClothesId=${state.selectedClothesId}`);

        // Optimistic cache check
        const cachedSnaps = aiRecommendCache.snaps.get(clothesId);
        let initialSnapId: string | null = null;

        // 현재 선택된 옷과 실행하려는 옷이 같고, 선택된 스냅이 있다면 유지
        if (state.selectedClothesId === clothesId && state.selectedSnapId) {
            initialSnapId = state.selectedSnapId;
        } else if (cachedSnaps) {
            initialSnapId = cachedSnaps.snaps[0]?.snapId;
        }

        console.log(`[AI] Execute -> Push URL (Clothes: ${clothesId}, InitialSnap: ${initialSnapId})`);

        setSearchParams(prev => {
            prev.set('aiRecommend', '1');
            prev.set('clothesId', String(clothesId));
            if (initialSnapId) prev.set('snapId', initialSnapId);
            else prev.delete('snapId');
            return prev;
        }, { replace: false });

    }, [state.selectedClothesId, state.selectedSnapId, setSearchParams]);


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
    };
};
