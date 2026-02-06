import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { Shirt } from "lucide-react";
import { SnapCardRow } from "./SnapCardRow";
import { UsedCategorySection } from "./UsedCategorySection";
import "./AiRecommendResultSheet.css";
import type { SnapInfo } from "@/api/snaps";
import type { UsedNormalized } from "@/api/used";

const LOADING_MESSAGES = [
    "추천 상품을 불러오는 중...",
    "유저님의 옷장을 분석하고 있어요...",
    "어울리는 코디를 찾고 있습니다...",
    "잠시만 기다려주세요..."
];

/**
 * AI 추천 결과 상태 타입 (UI용)
 */
type RecommendStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

/**
 * AI 추천 결과 Bottom Sheet Props
 */
type AiRecommendResultSheetProps = {
    isOpen: boolean;
    onClose: () => void;
    title?: string; // 모달 제목 (Optional)

    // Snaps 영역
    snaps: SnapInfo[];
    selectedSnapId: string | null;
    onSnapSelect: (snapId: string) => void;
    isLoadingSnaps: boolean;
    snapsError: string | null;
    onRetrySnaps?: () => void;

    // Used 영역
    used: UsedNormalized;
    isLoadingUsed: boolean;
    usedError: string | null;
    usedStatus: RecommendStatus;
    onRetryUsed?: () => void;
    onClothesClick?: (clothesId: number) => void;

    // 가상피팅 관련
    onPinClick?: (category: string, clothesId: number) => void;
    isSelected?: (category: string, clothesId: number) => boolean;
    selectedCount?: number;
    onStartVirtualFitting?: () => void;
    seedClothesId?: number | null;
};

/**
 * AI 추천 결과 Bottom Sheet
 */
export const AiRecommendResultSheet: React.FC<
    AiRecommendResultSheetProps
> = ({
    isOpen,
    onClose,
    title = "AI 추천 결과", // Default Title
    snaps,
    selectedSnapId,
    onSnapSelect,
    isLoadingSnaps,
    snapsError,
    onRetrySnaps,
    used,
    isLoadingUsed,
    usedError,
    usedStatus,
    onRetryUsed,
    onClothesClick,
    onPinClick,
    isSelected,
    selectedCount = 0,
    onStartVirtualFitting,
    seedClothesId,
}) => {
        const [isAnimating, setIsAnimating] = useState(false);
        const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0]);
        const panelRef = useRef<HTMLDivElement>(null);
        const dragStartY = useRef<number | null>(null);
        const currentY = useRef(0);

        const handlePointerDown = (e: React.PointerEvent) => {
            dragStartY.current = e.clientY;
            if (panelRef.current) {
                panelRef.current.style.transition = 'none';
            }
        };

        const handlePointerMove = (e: React.PointerEvent) => {
            if (dragStartY.current === null || !panelRef.current) return;

            const deltaY = e.clientY - dragStartY.current;
            if (deltaY < 0) return;

            currentY.current = deltaY;
            panelRef.current.style.transform = `translateX(-50%) translateY(${deltaY}px)`;
        };

        const handlePointerUp = () => {
            if (dragStartY.current === null || !panelRef.current) return;
            dragStartY.current = null;

            panelRef.current.style.transition = 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1)';

            if (currentY.current > 80) {
                onClose();
                panelRef.current.style.transform = '';
            } else {
                panelRef.current.style.transform = '';
                currentY.current = 0;
            }
        };

        // Body Scroll Lock + 스크롤바 너비 보정
        useEffect(() => {
            if (isOpen) {
                currentY.current = 0;
                dragStartY.current = null;

                const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

                // Body 스크롤 비활성화 + 스크롤바 보정
                document.body.style.overflow = 'hidden';
                document.body.style.paddingRight = `${scrollbarWidth}px`;

                // 애니메이션 시작 (requestAnimationFrame으로 다음 프레임에 실행)
                requestAnimationFrame(() => {
                    setIsAnimating(true);
                });

                return () => {
                    document.body.style.overflow = '';
                    document.body.style.paddingRight = '';
                    setIsAnimating(false);
                };
            }
        }, [isOpen]);

        // Loading Message Rotation
        useEffect(() => {
            let intervalId: ReturnType<typeof setInterval>;

            if (usedStatus === 'loading' || isLoadingSnaps) {
                setLoadingMessage(LOADING_MESSAGES[0]); // Reset to first message
                let index = 0;
                intervalId = setInterval(() => {
                    index = (index + 1) % LOADING_MESSAGES.length;
                    setLoadingMessage(LOADING_MESSAGES[index]);
                }, 3000);
            }

            return () => {
                if (intervalId) clearInterval(intervalId);
            };
        }, [usedStatus, isLoadingSnaps]);

        // Overlay 클릭으로 닫기
        const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
            // overlay를 직접 클릭한 경우에만 닫기
            if (e.target === e.currentTarget) {
                onClose();
            }
        };

        if (!isOpen) return null;

        // Portal로 document.body에 렌더링
        return createPortal(
            <div className="aiSheetOverlay" onMouseDown={handleOverlayClick}>
                <div
                    ref={panelRef}
                    className="aiSheetPanel"
                    data-open={isAnimating}
                    onMouseDown={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="ai-sheet-title"
                >
                    {/* 드래그 영역 래퍼 */}
                    <div
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerLeave={handlePointerUp}
                        style={{ touchAction: 'none', cursor: 'grab' }}
                    >
                        <div className="aiSheetHandle" aria-hidden="true" />
                        <header className="aiSheetHeader">
                            <h1 id="ai-sheet-title">{title}</h1>
                            <button
                                onClick={onClose}
                                type="button"
                                aria-label="닫기"
                                onPointerDown={(e) => e.stopPropagation()}
                            >
                                ✕
                            </button>
                        </header>
                    </div>

                    {/* Body (스크롤 영역) */}
                    <main className="aiSheetBody">
                        {isLoadingSnaps ? (
                            <div className="aiSheetLoading" style={{ height: '100%' }}>
                                <span key={loadingMessage} className="aiSheetLoadingText">
                                    {loadingMessage}
                                </span>
                                <div className="aiSheetLoadingSpinner" />
                            </div>
                        ) : (
                            <>
                                {/* 추천 스냅 섹션 */}
                                <section className="aiSheetSection">
                                    {snapsError ? (
                                        <div className="aiSheetError">
                                            <p>{snapsError}</p>
                                            {onRetrySnaps && (
                                                <button
                                                    className="aiSheetRetryBtn"
                                                    onClick={onRetrySnaps}
                                                >
                                                    다시 시도
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <SnapCardRow
                                            snaps={snaps}
                                            selectedSnapId={selectedSnapId}
                                            onSnapSelect={onSnapSelect}
                                        />
                                    )}
                                </section>

                                {/* 추천 상품 섹션 */}
                                <section className="aiSheetSection">
                                    {!isLoadingSnaps && usedStatus !== 'loading' && usedStatus !== 'idle' && (
                                        <h3 className="aiSheetSectionTitle">이 코디와 찰떡! 매칭률 높은 유저 아이템</h3>
                                    )}

                                    {/* ⚠️ usedStatus 기반 렌더링 */}
                                    {usedStatus === 'loading' ? (
                                        <div className="aiSheetLoading">
                                            <span key={loadingMessage} className="aiSheetLoadingText">
                                                {loadingMessage}
                                            </span>
                                            <div className="aiSheetLoadingSpinner" />
                                        </div>
                                    ) : usedStatus === 'error' ? (
                                        <div className="aiSheetError">
                                            <p>{usedError || "오류가 발생했습니다"}</p>
                                            {onRetryUsed && (
                                                <button
                                                    className="aiSheetRetryBtn"
                                                    onClick={onRetryUsed}
                                                >
                                                    다시 시도
                                                </button>
                                            )}
                                        </div>
                                    ) : usedStatus === 'empty' ? (
                                        <div className="aiSheetEmpty">
                                            대체 가능한 유저 옷이 없습니다
                                        </div>
                                    ) : usedStatus === 'success' ? (
                                        <div className="aiSheetCategories">
                                            {used.map((category) => (
                                                <UsedCategorySection
                                                    key={category.categoryId}
                                                    category={category}
                                                    onClothesClick={onClothesClick}
                                                    onPinClick={onPinClick}
                                                    isSelected={isSelected}
                                                    seedClothesId={seedClothesId}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        /* IDLE */
                                        <div className="aiSheetEmpty">
                                            {selectedSnapId ? (
                                                /* 
                                                 * selectedSnapId가 있는데 IDLE 상태라면
                                                 * 아직 로딩 트리거 전이거나 대기 상태.
                                                 * 화면상 크게 바뀌지 않도록 유지.
                                                 */
                                                <></>
                                            ) : (
                                                <>스냅을 선택하면 추천 상품이 표시됩니다</>
                                            )}
                                        </div>
                                    )}
                                </section>
                            </>
                        )}
                    </main>

                    {/* 가상피팅 시작 버튼 - 항상 표시 */}
                    {onStartVirtualFitting && (
                        <footer className="aiSheetFooter">
                            {selectedCount > 0 ? (
                                <button
                                    className="aiSheetVirtualFittingBtn"
                                    onClick={onStartVirtualFitting}
                                    aria-label={`가상피팅 시작 (${selectedCount}개 선택됨)`}
                                >
                                    <Shirt size={20} />
                                    <span>가상피팅 적용하기 ({selectedCount}개)</span>
                                </button>
                            ) : (
                                <div className="aiSheetVirtualFittingDisabled">
                                    <Shirt size={18} />
                                    <span>핀 아이콘으로 가상피팅할 옷을 선택하세요</span>
                                </div>
                            )}
                        </footer>
                    )}
                </div>
            </div>,
            document.body
        );
    };
