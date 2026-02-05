package com.ssafy.refit.domain.clothes.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 의류 상세 정보 조회를 위한 응답 DTO입니다.
 * 의류의 기본 정보, 판매 정보, 추가 이미지, 스타일 등을 포함합니다.
 */
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ClothesAndSalesInfoDetailResponse {

    /** 대표 이미지 URL (thumbnail) */
    private String thumbnail;

    /** 추가 이미지 정보 (ID와 URL을 포함) */
    private List<AddedImageDto> images;

    /** 상품명 */
    private String productName;
    /** 대분류 카테고리명 */
    private String majorCategory; // categories.parent_id의 category
    /** 소분류 카테고리명 */
    private String subCategory; // categories.category_id의 category
    /** 사이즈 */
    private String size;
    /** 구매 가격 */
    private Integer purchasePrice;
    /** 구매 일자 */
    private LocalDateTime purchasedAt;
    /** 찜 개수 */
    private Integer wishlistCount;

    /** 비공개 여부 (0: 공개, 1: 비공개) */
    private Boolean isPrivate;

    /** 등록 일시 */
    private LocalDateTime createdAt;

    /** 스타일 태그 목록 (styles.style) */
    private List<String> styles;

    /** 희망 판매 가격 (SalesInfo) */
    private Integer price;
    /** 상세 설명 (SalesInfo) */
    private String description;
    /** 현재 입찰가 (SalesInfo) */
    private Integer currentBid;
    /** 입찰 시작가 (SalesInfo) */
    private Integer minimumBid;
    /** 입찰 수 (SalesInfo) */
    private Integer bidCount;

    /** 입찰 인원 수 (bids 테이블 DISTINCT bidder_id) */
    private Integer bidderCount;

    /** 경매 종료 일시 (SalesInfo) */
    private LocalDateTime auctionEndAt;

    /** 경매 진행 여부 (0: 일반 판매, 1: 경매) */
    @JsonProperty("is_bidding")
    private Integer isBidding;

    /** 내 입찰이 최고가인지 확인 */
    private Boolean isHighestBidder;

    /** 본인 옷 여부 */
    private Boolean isOwner;

    /** 옷 주인 사용자 ID */
    private Integer ownerId;
    /** 거래 진행 중 여부 (TRADING) */
    private Boolean isTrading;
    /** 삭제 가능 여부 */
    private Boolean isDeletable;

    @Builder
    public ClothesAndSalesInfoDetailResponse(
            String thumbnail,
            List<AddedImageDto> images,
            String productName,
            String majorCategory,
            String subCategory,
            String size,
            Integer purchasePrice,
            LocalDateTime purchasedAt,
            Integer wishlistCount,
            Boolean isPrivate,
            LocalDateTime createdAt,
            List<String> styles,
            Integer price,
            String description,
            Integer currentBid,
            Integer minimumBid,
            Integer bidCount,
            Integer bidderCount,
            LocalDateTime auctionEndAt,
            Integer isBidding,
            Boolean isHighestBidder,
            Boolean isOwner,
            Integer ownerId,
            Boolean isTrading,
            Boolean isDeletable) {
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
        this.bidderCount = bidderCount;
        this.auctionEndAt = auctionEndAt;
        this.isBidding = isBidding;
        this.isHighestBidder = isHighestBidder;
        this.isOwner = isOwner;
        this.ownerId = ownerId;
        this.isTrading = isTrading;
        this.isDeletable = isDeletable;
    }
}