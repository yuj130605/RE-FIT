import { useState, useCallback } from "react";
import { getSnaps, type SnapsResponse } from "@/api/snaps";
import { getUsed, type UsedNormalized } from "@/api/used";
import { normalizeUsedResponse } from "@/utils/snapUtils";

/**
 * AI 추천 모드 상태 타입
 * ⚠️ selectedSnapId는 string | null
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

    // snap 선택 (⚠️ string)
    selectedSnapId: string | null;

    // used 매핑(추천 유저옷)
    isLoadingUsed: boolean;
    usedError: string | null;
    used: UsedNormalized;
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
        selectedSnapId: null, // string | null
        isLoadingUsed: false,
        usedError: null,
        used: [],
    });

    /**
     * 의류 선택 시 - 스냅 목록 로딩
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

            setState((prev) => ({
                ...prev,
                isLoadingSnaps: false,
                snapsResponse: response,
                snapsLoadedForClothesId: clothesId,
                // ⚠️ snapId는 이미 string
                selectedSnapId:
                    response.snaps.length > 0 ? response.snaps[0].snapId : null,
            }));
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
     * 스냅 재시도
     */
    const retryLoadSnaps = useCallback(() => {
        if (state.selectedClothesId !== null) {
            handleClothesSelect(state.selectedClothesId);
        }
    }, [state.selectedClothesId, handleClothesSelect]);

    /**
     * Used 매핑 로딩 함수
     * ⚠️ snapId는 string
     */
    const loadUsedMapping = useCallback(
        async (snapId: string) => {
            if (!state.snapsResponse) {
                console.error("snaps 데이터가 없어 used 로딩 불가");
                return;
            }

            setState((prev) => ({
                ...prev,
                isLoadingUsed: true,
                usedError: null,
                used: [],
            }));

            try {
                const response = await getUsed(snapId); // string 전달
                const normalized = normalizeUsedResponse(
                    response,
                    currentUserId
                );

                setState((prev) => ({
                    ...prev,
                    isLoadingUsed: false,
                    used: normalized,
                }));
            } catch (error) {
                console.error("추천 상품 로딩 실패:", error);
                setState((prev) => ({
                    ...prev,
                    isLoadingUsed: false,
                    usedError: "추천 상품을 불러올 수 없습니다",
                    used: [],
                }));
            }
        },
        [state.snapsResponse, currentUserId]
    );

    /**
     * Used 재시도
     */
    const retryLoadUsed = useCallback(() => {
        if (state.selectedSnapId !== null) {
            loadUsedMapping(state.selectedSnapId);
        }
    }, [state.selectedSnapId, loadUsedMapping]);

    /**
     * AI 추천 실행 버튼 클릭 시
     */
    const handleExecuteAiRecommend = useCallback(async () => {
        // 모달 즉시 오픈
        setState((prev) => ({ ...prev, isModalOpen: true }));

        // snaps가 있으면
        if (state.snapsResponse && state.snapsResponse.snaps.length > 0) {
            const snapIdToUse =
                state.selectedSnapId ?? state.snapsResponse.snaps[0].snapId;

            if (state.selectedSnapId !== snapIdToUse) {
                setState((prev) => ({ ...prev, selectedSnapId: snapIdToUse }));
            }

            // used 호출
            await loadUsedMapping(snapIdToUse);
        }
    }, [state.snapsResponse, state.selectedSnapId, loadUsedMapping]);

    /**
     * 스냅 선택 변경 시
     * ⚠️ snapId는 string
     */
    const handleSnapSelect = useCallback(
        async (snapId: string) => {
            setState((prev) => ({ ...prev, selectedSnapId: snapId }));
            await loadUsedMapping(snapId);
        },
        [loadUsedMapping]
    );

    /**
     * 모달 닫기
     */
    const handleCloseModal = useCallback(() => {
        setState((prev) => ({
            ...prev,
            isModalOpen: false,
            used: [],
            usedError: null,
        }));
    }, []);

    /**
     * AI 모드 진입
     */
    const enterAiMode = useCallback(() => {
        setState((prev) => ({ ...prev, isAiMode: true }));
    }, []);

    /**
     * AI 모드 취소 (전체 초기화)
     */
    const cancelAiMode = useCallback(() => {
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
