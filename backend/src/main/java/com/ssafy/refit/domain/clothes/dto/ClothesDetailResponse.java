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
public class ClothesDetailResponse {

    // thumbnail = clothes.image_url
    private String thumbnail;

    // added_clothes_images.image_url 목록
    private List<String> images;

    // clothes
    private String productName;
    private String majorCategory; // categories.parent_id의 category
    private String subCategory;   // categories.category_id의 category
    private String size;
    private Integer purchasePrice;
    private LocalDateTime purchasedAt;
    private Integer wishlistCount;

    @JsonProperty("is_private")
    private Integer isPrivate; // 0/1

    private LocalDateTime createdAt;

    // 스타일 이름 목록 (styles.style)
    private List<String> styles;

    // sales_infos (없을 수도 있음)
    private Integer price;
    private String description;
    private Integer currentBid;
    private Integer minimumBid;
    private Integer bidCount;
    private LocalDateTime auctionEndAt;

    @JsonProperty("is_bidding")
    private Integer isBidding; // 0/1

    @Builder
    public ClothesDetailResponse(
            String thumbnail,
            List<String> images,
            String productName,
            String majorCategory,
            String subCategory,
            String size,
            Integer purchasePrice,
            LocalDateTime purchasedAt,
            Integer wishlistCount,
            Integer isPrivate,
            LocalDateTime createdAt,
            List<String> styles,
            Integer price,
            String description,
            Integer currentBid,
            Integer minimumBid,
            Integer bidCount,
            LocalDateTime auctionEndAt,
            Integer isBidding
    ) {
        this.thumbnail = thumbnail;
        this.images = images;
        this.productName = productName;
        this.majorCategory = majorCategory;
        this.subCategory = subCategory;
        this.size = size;
        this.purchasePrice = purchasePrice;
        this.purchasedAt = purchasedAt;
        this.wishlistCount = wishlistCount;
        this.isPrivate = isPrivate;
        this.createdAt = createdAt;
        this.styles = styles;
        this.price = price;
        this.description = description;
        this.currentBid = currentBid;
        this.minimumBid = minimumBid;
        this.bidCount = bidCount;
        this.auctionEndAt = auctionEndAt;
        this.isBidding = isBidding;
    }
}