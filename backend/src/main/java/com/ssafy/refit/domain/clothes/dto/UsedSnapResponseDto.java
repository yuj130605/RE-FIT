package com.ssafy.refit.domain.clothes.dto;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

/**
 * 프론트엔드에 전달할 최종 응답 DTO입니다.
 * AI가 추천한 정보와 DB에 있는 상세 정보를 합쳐서 구성합니다..
 */
@Getter
@Builder
public class UsedSnapResponseDto {

    private String snapId; // 요청했던 스냅 ID, Long → String (JS Number 정밀도 문제)
    private List<RecommendedItemDto> recommendedItems; // 추천 아이템 목록

    public static UsedSnapResponseDto of(Long snapId, List<RecommendedItemDto> items) {
        return UsedSnapResponseDto.builder()
                .snapId(String.valueOf(snapId)) // Long → String 변환
                .recommendedItems(items)
                .build();
    }

    @Getter
    @Builder
    public static class RecommendedItemDto {
        private Integer musinsaProductId; // 기준이 된 무신사 상품 ID
        private List<RecommendedClothesDto> replaceItems; // 대체 가능한 내 옷/중고 옷 리스트
    }

    @Getter
    @Builder
    public static class RecommendedClothesDto {
        private Integer clothesId; // 옷 ID
        private Integer ownerId; // 옷 주인 ID
        private Float similarityScore; // AI가 계산한 유사도
        private Integer price; // 판매 희망 가격 (SalesInfo)
        private String imageUrl; // 옷 이미지 (Clothes)
        private String productName; // 상품명 (Clothes)
        private Integer majorCategoryId; // 대분류 카테고리 ID
        private String majorCategoryName; // 대분류 카테고리명

        // 엔티티(Clothes, SalesInfo)와 점수(Score)를 받아서 DTO로 변환하는 메서드
        public static RecommendedClothesDto from(Clothes clothes, SalesInfo salesInfo, Float similarityScore) {
            // 대분류 카테고리 정보 추출
            Integer majorCategoryId = null;
            String majorCategoryName = null;

            if (clothes.getCategory() != null) {
                // 소분류의 부모(대분류) 정보 가져오기
                if (clothes.getCategory().getParent() != null) {
                    majorCategoryId = clothes.getCategory().getParent().getCategoryId().intValue();
                    majorCategoryName = clothes.getCategory().getParent().getCategory();
                } else {
                    // 이미 대분류인 경우
                    majorCategoryId = clothes.getCategory().getCategoryId().intValue();
                    majorCategoryName = clothes.getCategory().getCategory();
                }
            }

            return RecommendedClothesDto.builder()
                    .clothesId(clothes.getClothesId())
                    .ownerId(clothes.getOwner().getUserId())
                    .similarityScore(similarityScore)
                    .price(salesInfo != null ? salesInfo.getPrice() : null) // 판매 정보가 없으면 null 또는 구매가 대체 가능
                    .imageUrl(clothes.getImageUrl())
                    .productName(clothes.getProductName())
                    .majorCategoryId(majorCategoryId)
                    .majorCategoryName(majorCategoryName)
                    .build();
        }
    }
}
