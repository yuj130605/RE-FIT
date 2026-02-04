import React from "react";
import "./UsedClothesCard.css";
import type { RecommendedClothes } from "@/api/used";

/**
 * 개별 유저 옷 카드 Props
 */
type UsedClothesCardProps = {
    cloth: RecommendedClothes & { isMine?: boolean };
    onClick?: () => void;
};

/**
 * 개별 유저 옷 카드
 */
export const UsedClothesCard: React.FC<UsedClothesCardProps> = ({
    cloth,
    onClick,
}) => {
    return (
        <div
            className="used-clothes-card"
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
                {cloth.isMine && (
                    <div className="used-clothes-card__mine-badge">내 옷</div>
                )}
                {cloth.similarityScore !== undefined && (
                    <div className="used-clothes-card__similarity">
                        {Math.round(cloth.similarityScore * 100)}% 유사
                    </div>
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
