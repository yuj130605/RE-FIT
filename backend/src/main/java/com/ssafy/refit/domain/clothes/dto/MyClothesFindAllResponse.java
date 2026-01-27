package com.ssafy.refit.domain.clothes.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MyClothesFindAllResponse {

    private List<ClothesItemResponse> items;
    private Integer currentPage;
    private Integer itemLimit;
    private Integer totalItems;
    private Integer totalPages;

    @Builder
    public MyClothesFindAllResponse(List<ClothesItemResponse> items, Integer currentPage, Integer itemLimit,
                                    Integer totalItems, Integer totalPages) {
        this.items = items;
        this.currentPage = currentPage;
        this.itemLimit = itemLimit;
        this.totalItems = totalItems;
        this.totalPages = totalPages;
    }

    @Getter
    @NoArgsConstructor(access = AccessLevel.PROTECTED)
    public static class ClothesItemResponse {
        private Integer clothesId;
        private String imageUrl;
        private CategoryResponse category;
        private String size;
        private String productName;
        private List<String> style;
        private Integer purchasePrice;
        private LocalDateTime purchasedAt;

        @JsonProperty("is_private")
        private Integer isPrivate;

        @Builder
        public ClothesItemResponse(Integer clothesId, String imageUrl, CategoryResponse category, String size,
                String productName, List<String> style, Integer purchasePrice, LocalDateTime purchasedAt,
                Integer isPrivate) {
            this.clothesId = clothesId;
            this.imageUrl = imageUrl;
            this.category = category;
            this.size = size;
            this.productName = productName;
            this.style = style;
            this.purchasePrice = purchasePrice;
            this.purchasedAt = purchasedAt;
            this.isPrivate = isPrivate;
        }
    }

    @Getter
    @NoArgsConstructor(access = AccessLevel.PROTECTED)
    public static class CategoryResponse {
        private String majorCategory;
        private String subCategory;

        @Builder
        public CategoryResponse(String majorCategory, String subCategory) {
            this.majorCategory = majorCategory;
            this.subCategory = subCategory;
        }
    }
}
