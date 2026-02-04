package com.ssafy.refit.domain.product.dto;

import com.ssafy.refit.domain.product.entity.MusinsaProduct;
import com.ssafy.refit.domain.product.entity.MusinsaSnap;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

// SnapListResponseDto: 스냅 리스트 응답 DTO
@Getter
@Builder
public class SnapListResponseDto {
    private Integer clothesId;
    private List<SnapDto> snaps;

    // of 메서드: 정적 팩토리 생성 방식(객체 생성을 위한 메서드)
    public static SnapListResponseDto of(Integer clothesId, List<SnapDto> snaps) {
        return SnapListResponseDto.builder()
                .clothesId(clothesId)
                .snaps(snaps)
                .build();
    }

    // SnapDto: 스냅 DTO
    @Getter
    @Builder
    public static class SnapDto {
        private String snapId; // Long → String (JS Number 정밀도 문제)
        private String snapThumbnailUrl; // image_urls[0]
        private List<MusinsaProductDto> musinsaProducts;

        // of 메서드: 정적 팩토리 생성 방식(객체 생성을 위한 메서드)
        public static SnapDto of(MusinsaSnap snap, List<MusinsaProductDto> products, String thumbnailUrl) {
            return SnapDto.builder()
                    .snapId(String.valueOf(snap.getSnapId())) // Long → String 변환
                    .snapThumbnailUrl(thumbnailUrl)
                    .musinsaProducts(products)
                    .build();
        }
    }

    // MusinsaProductDto: 무신사 상품 DTO
    @Getter
    @Builder
    public static class MusinsaProductDto {
        private Integer goodsNo;
        private String productName;
        private String brand;
        private Integer price;
        private Integer categoryId;
        private String imageUrl;

        // from 메서드: 정적 팩토리 생성 방식(객체 생성을 위한 메서드)
        public static MusinsaProductDto from(MusinsaProduct entity) {
            return MusinsaProductDto.builder()
                    .goodsNo(entity.getGoodsNo())
                    .productName(entity.getProductName())
                    .brand(entity.getBrand())
                    .price(entity.getPrice())
                    .categoryId(entity.getCategory() != null ? Integer.valueOf(entity.getCategory().getCategoryId()) : null)
                    .imageUrl(entity.getImageUrl())
                    .build();
        }
    }
}