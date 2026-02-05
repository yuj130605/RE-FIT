import React from "react";
import "./SnapCard.css";
import type { SnapInfo } from "@/api/snaps";

/**
 * 개별 스냅 카드 Props
 */
type SnapCardProps = {
    snap: SnapInfo;
    isSelected: boolean;
    onClick: () => void;
};

/**
 * 개별 스냅 카드
 */
export const SnapCard: React.FC<SnapCardProps> = ({
    snap,
    isSelected,
    onClick,
}) => {
    const itemCount = snap.totalItemCount ?? snap.musinsaProducts?.length ?? 0;

    return (
        <div
            className={`snap-card ${isSelected ? "snap-card--selected" : ""}`}
            onClick={onClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    onClick();
                }
            }}
        >
            <div className="snap-card__image-wrapper">
                <img
                    src={snap.snapThumbnailUrl}
                    alt="스냅"
                    className="snap-card__image"
                />
                {isSelected && (
                    <div className="snap-card__selected-overlay">
                        <div className="snap-card__selected-badge">선택됨</div>
                    </div>
                )}
            </div>
            <div className="snap-card__info">
                <div className="snap-card__item-count">{itemCount}개 아이템</div>
            </div>
        </div>
    );
};
