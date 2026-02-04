import { useState, useCallback, useRef, useEffect } from "react";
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
    snapsResponse: SnapsResponse | null; // 전체 응답 저장 (카테고리 매핑용)
    snapsLoadedForClothesId: number | null;

    // 모달
    isModalOpen: boolean;

    // snap 선택
    selectedSnapId: string | null;

    // used 매핑(추천 유저옷)
    isLoadingUsed: boolean;
    usedError: string | null;
    used: UsedNormalized;
    usedStatus: RecommendStatus;
};

/**
 * AI 추천 모드 컨트롤러 훅
 */
export const useAiRecommendController = (currentUserId?: number) => {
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

    // Request ID for Race Condition Handling
    const requestIdRef = useRef(0);

    /**
     * 의류 선택 시 - 스냅 목록 로딩 + 결정적 정렬(Deterministic Sort)
     */
    const handleClothesSelect = useCallback(async (clothesId: number) => {
        setState((prev) => ({
            ...prev,
            selectedClothesId: clothesId,
            isLoadingSnaps: true,
            snapsError: null,
        }));

        try {
            const response = await getSnaps(clothesId);

            // 1. 클라이언트 측 확정 정렬 (서버 순서 의존 X)
            // snapId 기준 오름차순 (문자열)
            const sortedSnaps = [...response.snaps].sort((a, b) =>
                String(a.snapId).localeCompare(String(b.snapId))
            );
            const sortedResponse = { ...response, snaps: sortedSnaps };

            setState((prev) => ({
                ...prev,
                isLoadingSnaps: false,
                snapsResponse: sortedResponse,
                snapsLoadedForClothesId: clothesId,
                // 스냅 로딩 시점에는 선택 안 함 (모달 열 때 결정) 
                // 또는 미리 첫 번째 선택 (여기서는 null로 두고 모달 열 때 설정)
                selectedSnapId: null,
            }));

            console.log(`[AI] Snaps Loaded & Sorted: ${sortedSnaps.length} items. First: ${sortedSnaps[0]?.snapId}`);

        } catch (error) {
            console.error("스냅 로딩 실패:", error);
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
     * Used 매핑 로딩 (내부 로직만 담당)
     */
    const loadUsedMapping = useCallback(
        async (snapId: string) => {
            // Request ID 증가
            const requestId = ++requestIdRef.current;

            console.log(`[AI] Fetch Fetching Used: ${snapId} (ReqID: ${requestId})`);

            try {
                const response = await getUsed(snapId);

                // 최신 요청 검증
                if (requestId !== requestIdRef.current) {
                    console.log(`[AI] Stale Response Ignored: (ReqID: ${requestId} vs ${requestIdRef.current})`);
                    return;
                }

                const normalized = normalizeUsedResponse(response, currentUserId);
                const nextStatus: RecommendStatus = normalized.length > 0 ? 'success' : 'empty';

                setState((prev) => ({
                    ...prev,
                    isLoadingUsed: false,
                    usedStatus: nextStatus,
                    used: normalized,
                }));

            } catch (error) {
                if (requestId !== requestIdRef.current) return;

                console.error("추천 상품 로딩 실패:", error);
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
     * ⚠️ Effect: selectedSnapId 변경 시에만 fetch 실행 (Single Source of Truth)
     */
    useEffect(() => {
        // 모달이 열려있고, selectedSnapId가 있을 때만 실행
        if (state.isModalOpen && state.selectedSnapId) {
            loadUsedMapping(state.selectedSnapId);
        }
    }, [state.isModalOpen, state.selectedSnapId, loadUsedMapping]);


    /**
     * AI 추천 실행 (모달 오픈)
     */
    const handleExecuteAiRecommend = useCallback(() => {
        setState((prev) => {
            // 2. 초기 선택: 항상 첫 번째 스냅 (Deterministic)
            const snaps = prev.snapsResponse?.snaps || [];
            const firstSnapId = snaps.length > 0 ? snaps[0].snapId : null;

            console.log(`[AI] Open Modal. Initial Select: ${firstSnapId}`);

            return {
                ...prev,
                isModalOpen: true,
                selectedSnapId: firstSnapId,
                // 초기 로딩 상태 설정 (깜빡임 방지)
                usedStatus: firstSnapId ? 'loading' : 'idle',
                isLoadingUsed: !!firstSnapId,
                usedError: null,
                used: [], // 이전 결과 비우기 (선택적)
            };
        });
    }, []);

    /**
     * 스냅 선택 변경
     */
    const handleSnapSelect = useCallback((snapId: string) => {
        // setState만 수행 -> useEffect가 fetch 트리거
        setState((prev) => ({
            ...prev,
            selectedSnapId: snapId,
            usedStatus: 'loading',
            isLoadingUsed: true,
            usedError: null,
        }));
    }, []);

    /**
     * 재시도
     */
    const retryLoadSnaps = useCallback(() => {
        if (state.selectedClothesId !== null) {
            handleClothesSelect(state.selectedClothesId);
        }
    }, [state.selectedClothesId, handleClothesSelect]);

    const retryLoadUsed = useCallback(() => {
        if (state.selectedSnapId !== null) {
            // 강제로 다시 부르기 위해 ref만 증가시키거나... 
            // useEffect 의존성 밖에서 호출
            loadUsedMapping(state.selectedSnapId);
        }
    }, [state.selectedSnapId, loadUsedMapping]);


    /**
     * 모달 닫기
     */
    const handleCloseModal = useCallback(() => {
        // 진행 중인 요청 무효화
        requestIdRef.current++;

        setState((prev) => ({
            ...prev,
            isModalOpen: false,
            used: [],
            usedStatus: 'idle',
            usedError: null,
            selectedSnapId: null, // 선택 초기화
        }));
    }, []);

    /**
     * AI 모드 진입/취소
     */
    const enterAiMode = useCallback(() => {
        setState((prev) => ({ ...prev, isAiMode: true }));
    }, []);

    const cancelAiMode = useCallback(() => {
        requestIdRef.current++; // 요청 무효화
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
    }, []);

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
