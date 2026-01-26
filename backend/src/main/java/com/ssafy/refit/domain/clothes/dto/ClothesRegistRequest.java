package com.ssafy.refit.domain.clothes.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.ssafy.refit.domain.clothes.entity.SaleTypeTmp;

import lombok.*;

import jakarta.validation.constraints.NotNull;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ClothesRegistRequest {

    // 필수 정보
    @NotNull(message = "카테고리는 필수입니다.")
    private Short categoryId;

    @NotNull(message = "이미지는 필수입니다.")
    private MultipartFile image;

    // 선택 정보 (Clothes)
    private String productName;
    private Integer purchasedPrice;
    private List<Integer> styleId;
    private LocalDateTime purchasedAt;
    private String size;

    @JsonProperty("is_private")
    private Integer isPrivate;      // 공개 : 0, 비공개 : 1

    // 선택 정보 (SalesInfo)
//    private SaleTypeTmp saleType; // FIXED, AUCTION
//    private Integer price;
//    private String description;
//
//    // 경매 관련 정보
//    private Integer minimumBid;
//    private LocalDateTime auctionEndAt;

    @Builder
    public ClothesRegistRequest(Short categoryId, String imageUrl, String productName, Integer purchasedPrice,
            List<Integer> styleId, LocalDateTime purchasedAt, String size, Integer isPrivate,
            SaleTypeTmp saleType, Integer price, String description,
            Integer minimumBid, LocalDateTime auctionEndAt) {
        this.categoryId = categoryId;
//        this.imageUrl = imageUrl;
        this.productName = productName;
        this.purchasedPrice = purchasedPrice;
        this.styleId = styleId;
        this.purchasedAt = purchasedAt;
        this.size = size;
        this.isPrivate = isPrivate;
//        this.saleType = saleType;
//        this.price = price;
//        this.description = description;
//        this.minimumBid = minimumBid;
//        this.auctionEndAt = auctionEndAt;
    }
}