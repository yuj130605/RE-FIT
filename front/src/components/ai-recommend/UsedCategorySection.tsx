import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { UsedClothesCard } from "./UsedClothesCard";
import "./UsedCategorySection.css";
import type { CategorySection } from "@/api/used";

/**
 * 카테고리별 유저 옷 섹션 Props
 */
type UsedCategorySectionProps = {
    category: CategorySection;
    onClothesClick?: (clothesId: number) => void;
    onPinClick?: (category: string, clothesId: number) => void;
    isSelected?: (category: string, clothesId: number) => boolean;
    seedClothesId?: number | null;
};

/**
 * 카테고리별 유저 옷 섹션
 */
export const UsedCategorySection: React.FC<UsedCategorySectionProps> = ({
    category,
    onClothesClick,
    onPinClick,
    isSelected,
    seedClothesId,
}) => {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [showLeftBtn, setShowLeftBtn] = useState(false);
    const [showRightBtn, setShowRightBtn] = useState(false);

    // 스크롤 상태 체크
    const checkScroll = () => {
        if (!scrollRef.current) return;
        const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;

        // 오차가 있을 수 있으므로 1px 여유
        setShowLeftBtn(scrollLeft > 1);
        setShowRightBtn(scrollLeft + clientWidth < scrollWidth - 1);
    };

    useEffect(() => {
        const el = scrollRef.current;
        if (!el) return;

        checkScroll(); // 초기 로드 시 체크
        el.addEventListener("scroll", checkScroll);
        window.addEventListener("resize", checkScroll);

        return () => {
            el.removeEventListener("scroll", checkScroll);
            window.removeEventListener("resize", checkScroll);
        };
    }, [category.clothes]);

    const handleScroll = (direction: "left" | "right") => {
        if (!scrollRef.current) return;
        const CARD_WIDTH = 140 + 10; // 카드 폭 + gap
        const scrollAmount = CARD_WIDTH * 2; // 한 번에 2개씩 이동

        scrollRef.current.scrollBy({
            left: direction === "left" ? -scrollAmount : scrollAmount,
            behavior: "smooth",
        });
    };

    if (category.clothes.length === 0) {
        return null;
    }

    return (
        <div className="used-category-section">
            <div className="used-category-section__header">
                <h3 className="used-category-section__title">
                    {category.categoryName}
                </h3>
                <span className="used-category-section__count">
                    {category.clothes.length}개
                </span>
            </div>

            {/* 버튼 위치 기준이 되는 body 컨테이너 추가 */}
            <div className="used-category-section__body">
                {showLeftBtn && (
                    <button
                        className="used-category-section__scroll-btn used-category-section__scroll-btn--left"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleScroll("left");
                        }}
                        aria-label="이전 상품"
                    >
                        <ChevronLeft size={18} />
                    </button>
                )}

                {showRightBtn && (
                    <button
                        className="used-category-section__scroll-btn used-category-section__scroll-btn--right"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleScroll("right");
                        }}
                        aria-label="다음 상품"
                    >
                        <ChevronRight size={18} />
                    </button>
                )}

                <div className="used-category-section__scroll-container" ref={scrollRef}>
                    {category.clothes.map((cloth) => {
                        const isSeed = seedClothesId === cloth.clothesId;
                        const isPinned = isSelected
                            ? isSelected(category.categoryName, cloth.clothesId)
                            : false;

                        return (
                            <UsedClothesCard
                                key={cloth.clothesId}
                                cloth={cloth}
                                // 카드 전체 클릭 = 선택 (onPinClick 로직 재사용)
                                onClick={onPinClick
                                    ? () => onPinClick(category.categoryName, cloth.clothesId)
                                    : undefined
                                }
                                // 핀 버튼 클릭 = 선택
                                onPinClick={onPinClick
                                    ? (e) => {
                                        e.stopPropagation();
                                        onPinClick(category.categoryName, cloth.clothesId);
                                    }
                                    : undefined
                                }
                                // 상세보기 버튼 클릭 = 상세 페이지 이동
                                onDetailClick={
                                    onClothesClick
                                        ? () => onClothesClick(cloth.clothesId)
                                        : undefined
                                }
                                isPinned={isPinned}
                                isSeedItem={isSeed}
                            />
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
