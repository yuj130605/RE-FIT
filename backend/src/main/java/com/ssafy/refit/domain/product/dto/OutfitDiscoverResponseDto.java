package com.ssafy.refit.domain.product.dto;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.product.entity.ClothesMusinsaMatch;
import com.ssafy.refit.domain.product.entity.MusinsaProduct;
import com.ssafy.refit.domain.product.entity.MusinsaSnap;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

/**
 * Outfit Discovery 응답 DTO
 * 공개 유저 상품으로 완성 가능한 스냅 코디 목록
 */
@Getter
@Builder
public class OutfitDiscoverResponseDto {
    private List<OutfitDto> outfits;
    private Integer totalOutfits;

    public static OutfitDiscoverResponseDto of(List<OutfitDto> outfits) {
        return OutfitDiscoverResponseDto.builder()
                .outfits(outfits)
                .totalOutfits(outfits.size())
                .build();
    }

    /**
     * 개별 코디 DTO
     */
    @Getter
    @Builder
    public static class OutfitDto {
        private String snapId; // Long → String (JS Number 정밀도 문제)
        private String snapImageUrl;
        private List<MatchedItemDto> items;
        private Integer totalItemCount;
        private Float totalSimilarityScore;

        public static OutfitDto of(MusinsaSnap snap, List<MatchedItemDto> items, int totalItems) {
            // 스냅 이미지 URL 파싱 (JSON 배열에서 첫 번째 추출)
            String imageUrl = extractFirstImageUrl(snap.getImageUrls());

            // 유사도 점수 합계 계산
            float totalScore = (float) items.stream()
                    .filter(i -> i.getMatchedClothes() != null && i.getMatchedClothes().getSimilarityScore() != null)
                    .mapToDouble(i -> i.getMatchedClothes().getSimilarityScore())
                    .sum();

            return OutfitDto.builder()
                    .snapId(String.valueOf(snap.getSnapId())) // Long → String 변환
                    .snapImageUrl(imageUrl)
                    .items(items)
                    .totalItemCount(totalItems)
                    .totalSimilarityScore(totalScore)
                    .build();
        }

        private static String extractFirstImageUrl(String imageUrlsJson) {
            if (imageUrlsJson == null || imageUrlsJson.isEmpty()) {
                return null;
            }
            // 간단한 JSON 배열 파싱: ["url1", "url2"] -> url1
            String trimmed = imageUrlsJson.trim();
            if (trimmed.startsWith("[") && trimmed.contains("\"")) {
                int start = trimmed.indexOf("\"") + 1;
                int end = trimmed.indexOf("\"", start);
                if (start > 0 && end > start) {
                    return trimmed.substring(start, end);
                }
            }
            return null;
        }
    }

    /**
     * 매칭된 아이템 DTO (무신사 상품 + 유저 상품)
     */
    @Getter
    @Builder
    public static class MatchedItemDto {
        private Integer musinsaProductId;
        private String musinsaProductName;
        private String musinsaImageUrl;
        private String musinsaBrand; // Added
        private Integer musinsaPrice; // Added
        private Integer categoryId;
        private Integer parentCategoryId;
        private MatchedClothesDto matchedClothes;

        public static MatchedItemDto of(MusinsaProduct product, ClothesMusinsaMatch match, Integer price) {
            Integer parentId = null;
            Integer catId = null;
            if (product.getCategory() != null) {
                catId = Integer.valueOf(product.getCategory().getCategoryId());
                if (product.getCategory().getParent() != null) {
                    parentId = Integer.valueOf(product.getCategory().getParent().getCategoryId());
                } else {
                    // 부모가 없으면 자기 자신이 대분류
                    parentId = catId;
                }
            }

            return MatchedItemDto.builder()
                    .musinsaProductId(product.getGoodsNo())
                    .musinsaProductName(product.getProductName())
                    .musinsaImageUrl(product.getImageUrl())
                    .musinsaBrand(product.getBrand()) // Added
                    .musinsaPrice(product.getPrice()) // Added
                    .categoryId(catId)
                    .parentCategoryId(parentId)
                    .matchedClothes(MatchedClothesDto.of(match, price))
                    .build();
        }
    }

    /**
     * 매칭된 유저 상품 DTO
     */
    @Getter
    @Builder
    public static class MatchedClothesDto {
        private Integer clothesId;
        private String imageUrl;
        private String productName;
        private Integer price; // SalesInfo price (or null)
        private Float similarityScore;

        public static MatchedClothesDto of(ClothesMusinsaMatch match, Integer price) {
            Clothes clothes = match.getClothes();
            return MatchedClothesDto.builder()
                    .clothesId(clothes.getClothesId())
                    .imageUrl(clothes.getImageUrl())
                    .productName(clothes.getProductName())
                    .price(price) // Set from passed parameter
                    .similarityScore(match.getSimilarityScore())
                    .build();
        }
    }
}
