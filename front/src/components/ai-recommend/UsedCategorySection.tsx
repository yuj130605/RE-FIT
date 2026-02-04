import React from "react";
import { UsedClothesCard } from "./UsedClothesCard";
import "./UsedCategorySection.css";
import type { CategorySection } from "@/api/used";

/**
 * 카테고리별 유저 옷 섹션 Props
 */
type UsedCategorySectionProps = {
    category: CategorySection;
    onClothesClick?: (clothesId: number) => void;
};

/**
 * 카테고리별 유저 옷 섹션
 */
export const UsedCategorySection: React.FC<UsedCategorySectionProps> = ({
    category,
    onClothesClick,
}) => {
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
            <div className="used-category-section__scroll-container">
                {category.clothes.map((cloth) => (
                    <UsedClothesCard
                        key={cloth.clothesId}
                        cloth={cloth}
                        onClick={
                            onClothesClick
                                ? () => onClothesClick(cloth.clothesId)
                                : undefined
                        }
                    />
                ))}
            </div>
        </div>
    );
};
