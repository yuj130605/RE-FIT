import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SnapCardRow } from "./SnapCardRow";
import { UsedCategorySection } from "./UsedCategorySection";
import "./AiRecommendResultSheet.css";
import type { SnapInfo } from "@/api/snaps";
import type { UsedNormalized } from "@/api/used";

/**
 * AI 추천 결과 Bottom Sheet Props
 */
type AiRecommendResultSheetProps = {
    isOpen: boolean;
    onClose: () => void;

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
    onRetryUsed?: () => void;
    onClothesClick?: (clothesId: number) => void;
};

/**
 * AI 추천 결과 Bottom Sheet
 */
export const AiRecommendResultSheet: React.FC<
    AiRecommendResultSheetProps
> = ({
    isOpen,
    onClose,
    snaps,
    selectedSnapId,
    onSnapSelect,
    isLoadingSnaps,
    snapsError,
    onRetrySnaps,
    used,
    isLoadingUsed,
    usedError,
    onRetryUsed,
    onClothesClick,
}) => {
        const [isAnimating, setIsAnimating] = useState(false);

        // Body Scroll Lock + 스크롤바 너비 보정
        useEffect(() => {
            if (isOpen) {
                // 스크롤바 너비 계산
                const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

                // Body 스크롤 비활성화 + 스크롤바 보정
                document.body.style.overflow = 'hidden';
                document.body.style.paddingRight = `${scrollbarWidth}px`;

                // 애니메이션 시작 (requestAnimationFrame으로 다음 프레임에 실행)
                requestAnimationFrame(() => {
                    setIsAnimating(true);
                });

                return () => {
                    // 복원
                    document.body.style.overflow = '';
                    document.body.style.paddingRight = '';
                    setIsAnimating(false);
                };
            }
        }, [isOpen]);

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
                    className="aiSheetPanel"
                    data-open={isAnimating}
                    onMouseDown={(e) => e.stopPropagation()} // Panel 내부 클릭은 전파 차단
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="ai-sheet-title"
                >
                    {/* 드래그 핸들 */}
                    <div className="aiSheetHandle" aria-hidden="true" />

                    {/* 헤더 */}
                    <header className="aiSheetHeader">
                        <h1 id="ai-sheet-title">AI 추천 결과</h1>
                        <button
                            onClick={onClose}
                            type="button"
                            aria-label="닫기"
                        >
                            ✕
                        </button>
                    </header>

                    {/* Body (스크롤 영역) */}
                    <main className="aiSheetBody">
                        {/* 추천 스냅 섹션 */}
                        <section className="aiSheetSection">
                            <h3 className="aiSheetSectionTitle">추천 스냅</h3>

                            {isLoadingSnaps ? (
                                <div className="aiSheetLoading">
                                    스냅을 불러오는 중...
                                </div>
                            ) : snapsError ? (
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
                            <h3 className="aiSheetSectionTitle">추천 상품 (유저 옷)</h3>

                            {isLoadingUsed ? (
                                <div className="aiSheetLoading">
                                    추천 상품을 불러오는 중...
                                </div>
                            ) : usedError ? (
                                <div className="aiSheetError">
                                    <p>{usedError}</p>
                                    {onRetryUsed && (
                                        <button
                                            className="aiSheetRetryBtn"
                                            onClick={onRetryUsed}
                                        >
                                            다시 시도
                                        </button>
                                    )}
                                </div>
                            ) : used.length === 0 ? (
                                <div className="aiSheetEmpty">
                                    {selectedSnapId ? (
                                        <>대체 가능한 유저 옷이 없습니다</>
                                    ) : (
                                        <>스냅을 선택하면 추천 상품이 표시됩니다</>
                                    )}
                                </div>
                            ) : (
                                <div className="aiSheetCategories">
                                    {used.map((category) => (
                                        <UsedCategorySection
                                            key={category.categoryId}
                                            category={category}
                                            onClothesClick={onClothesClick}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>
                    </main>
                </div>
            </div>,
            document.body
        );
    };
