import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SnapCard } from "./SnapCard";
import "./SnapCardRow.css";
import type { SnapInfo } from "@/api/snaps";

/**
 * 스냅 카드 가로 스크롤 Row Props
 * ⚠️ selectedSnapId는 string | null
 */
type SnapCardRowProps = {
    snaps: SnapInfo[];
    selectedSnapId: string | null;
    onSnapSelect: (snapId: string) => void;
};

/**
 * 스냅 카드 가로 스크롤 Row
 */
export const SnapCardRow: React.FC<SnapCardRowProps> = ({
    snaps,
    selectedSnapId,
    onSnapSelect,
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
    }, [snaps]);

    const handleScroll = (direction: "left" | "right") => {
        if (!scrollRef.current) return;
        const CARD_WIDTH = 160 + 10; // 카드 폭 + gap
        const scrollAmount = CARD_WIDTH * 2; // 한 번에 2개씩 이동

        scrollRef.current.scrollBy({
            left: direction === "left" ? -scrollAmount : scrollAmount,
            behavior: "smooth",
        });
    };

    if (snaps.length === 0) {
        return (
            <div className="snap-card-row__empty">
                추천 스냅이 없습니다
            </div>
        );
    }

    return (
        <div className="snap-card-row">
            {showLeftBtn && (
                <button
                    className="snap-card-row__scroll-btn snap-card-row__scroll-btn--left"
                    onClick={(e) => {
                        e.stopPropagation();
                        handleScroll("left");
                    }}
                    aria-label="이전 스냅"
                >
                    <ChevronLeft size={20} />
                </button>
            )}

            {showRightBtn && (
                <button
                    className="snap-card-row__scroll-btn snap-card-row__scroll-btn--right"
                    onClick={(e) => {
                        e.stopPropagation();
                        handleScroll("right");
                    }}
                    aria-label="다음 스냅"
                >
                    <ChevronRight size={20} />
                </button>
            )}

            <div className="snap-card-row__scroll-container" ref={scrollRef}>
                {snaps.map((snap) => (
                    <SnapCard
                        key={snap.snapId} // ⚠️ string key
                        snap={snap}
                        isSelected={snap.snapId === selectedSnapId} // ⚠️ string 비교
                        onClick={() => onSnapSelect(snap.snapId)} // ⚠️ string 전달
                    />
                ))}
            </div>
        </div>
    );
};
