import React from "react";
import { Pin } from "lucide-react";
import "./UsedClothesCard.css";
import type { RecommendedClothes } from "@/api/used";

/**
 * 개별 유저 옷 카드 Props
 */
type UsedClothesCardProps = {
    cloth: RecommendedClothes & { isMine?: boolean };
    /** 카드 전체 클릭 핸들러 (선택/해제) */
    onClick?: () => void;
    /** 핀 버튼 클릭 핸들러 (선택/해제) - onClick과 동일 역할 */
    onPinClick?: (e: React.MouseEvent) => void;
    /** 상세보기 버튼 클릭 핸들러 (페이지 이동) */
    onDetailClick?: () => void;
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
    onDetailClick,
    isPinned = false,
    isSeedItem = false,
}) => {
    // 카드 전체 클릭 시 동작: onPinClick 로직을 우선 사용 (이벤트 객체를 모의해서 호출하거나, 상위에서 처리된 onClick을 호출)
    // 여기서는 props로 전달된 onClick을 호출하되, 이것이 선택 로직임을 가정함.

    // 핀 버튼 클릭 핸들러 (이벤트 전파 방지 포함)
    const handlePinClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onPinClick) onPinClick(e);
        else if (onClick) onClick();
    };

    return (
        <div
            className={`used-clothes-card ${isPinned ? 'used-clothes-card--pinned' : ''}`}
            onClick={onClick} // 카드 전체 클릭 = 선택
            role="button"
            tabIndex={0}
        >
            <div className="used-clothes-card__image-wrapper">
                <>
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

                </>

                {cloth.similarityScore !== undefined && !isSeedItem && (
                    <div className="used-clothes-card__similarity">
                        {Math.round(cloth.similarityScore * 100)}% 유사
                    </div>
                )}

                {/* 핀 아이콘 */}
                {/* 카드 전체 클릭이 선택이므로, 이 버튼은 명시적인 선택 버튼 역할 유지 */}
                {(onPinClick || onClick) && (
                    <button
                        className={`used-clothes-card__pin-btn ${isPinned ? 'used-clothes-card__pin-btn--active' : ''}`}
                        onClick={handlePinClick}
                        aria-label={isPinned ? "선택 해제" : "선택"}
                    >
                        <Pin size={14} className={isPinned ? "fill-current" : ""} />
                    </button>
                )}
            </div>
            <div className="used-clothes-card__info">
                <div className="used-clothes-card__name">{cloth.productName}</div>
                {cloth.price != null && (
                    <div className="used-clothes-card__price">
                        {cloth.price.toLocaleString()}원
                    </div>
                )}

                {/* 상세보기 버튼 (New) */}
                {onDetailClick && (
                    <button
                        className="used-clothes-card__detail-btn"
                        onClick={(e) => {
                            e.stopPropagation(); // 선택 토글 방지
                            onDetailClick();
                        }}
                    >
                        상세보기
                    </button>
                )}
            </div>
        </div>
    );
};
