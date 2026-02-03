package com.ssafy.refit.domain.clothes.dto;

import com.ssafy.refit.domain.metadata.dto.CategoryResponse;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ClothesFindAllResponse {

    private List<ClothesItemResponse> items;
    private Integer currentPage;
    private Integer itemLimit;
    private Integer totalItems;
    private Integer totalPages;

    @Builder
    public ClothesFindAllResponse(List<ClothesItemResponse> items,
            Integer currentPage,
            Integer itemLimit,
            Integer totalItems,
            Integer totalPages) {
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
        private Integer currentBid;
        private Integer bidCount;
        private String auctionEndAt;

        @Builder
        public ClothesItemResponse(Integer clothesId,
                String imageUrl,
                CategoryResponse category,
                Integer currentBid,
                Integer bidCount,
                LocalDateTime auctionEndAt) {
            this.clothesId = clothesId;
            this.imageUrl = imageUrl;
            this.category = category;
            this.currentBid = currentBid;
            this.bidCount = bidCount;
            this.auctionEndAt = auctionEndAt != null ? auctionEndAt.toString() : null;
        }
    }
}