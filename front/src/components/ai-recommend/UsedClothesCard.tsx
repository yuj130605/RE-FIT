import React from "react";
import { Pin } from "lucide-react";
import "./UsedClothesCard.css";
import type { RecommendedClothes } from "@/api/used";

/**
 * 개별 유저 옷 카드 Props
 */
type UsedClothesCardProps = {
    cloth: RecommendedClothes & { isMine?: boolean };
    onClick?: () => void;
    onPinClick?: (e: React.MouseEvent) => void;
    isPinned?: boolean;
    isSeedItem?: boolean;
};

/**
 * 개별 유저 옷 카드
 */
export const UsedClothesCard: React.FC<UsedClothesCardProps> = ({
    cloth,
    onClick,
    onPinClick,
    isPinned = false,
    isSeedItem = false,
}) => {
    return (
        <div
            className={`used-clothes-card ${isPinned && !isSeedItem ? 'used-clothes-card--pinned' : ''}`}
            onClick={onClick}
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
        >
            <div className="used-clothes-card__image-wrapper">
                <img
                    src={cloth.imageUrl}
                    alt={cloth.productName}
                    className="used-clothes-card__image"
                />
                {/* 좌측 상단: isMine 또는 Seed 배지 (우선순위: Seed > isMine) */}
                {isSeedItem ? (
                    <div className="used-clothes-card__seed-badge">추천 기준</div>
                ) : cloth.isMine ? (
                    <div className="used-clothes-card__mine-badge">내 옷</div>
                ) : null}
                {cloth.similarityScore !== undefined && !isSeedItem && (
                    <div className="used-clothes-card__similarity">
                        {Math.round(cloth.similarityScore * 100)}% 유사
                    </div>
                )}

                {/* 핀 아이콘 */}
                {onPinClick && (
                    <button
                        className={`used-clothes-card__pin-btn ${isPinned ? 'used-clothes-card__pin-btn--active' : ''}`}
                        onClick={(e) => {
                            e.stopPropagation();
                            onPinClick(e);
                        }}
                        aria-label={isPinned ? "선택 해제" : "선택"}
                    >
                        <Pin size={14} className={isPinned ? "fill-current" : ""} />
                    </button>
                )}
            </div>
            <div className="used-clothes-card__info">
                <div className="used-clothes-card__name">{cloth.productName}</div>
                {cloth.price !== null && (
                    <div className="used-clothes-card__price">
                        {cloth.price.toLocaleString()}원
                    </div>
                )}
            </div>
        </div>
    );
};
