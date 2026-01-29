package com.ssafy.refit.domain.clothes.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * AI 서버와의 통신을 위한 DTO 클래스입니다.
 * 요청(AiRequest)과 응답(AiResponse)의 구조를 정의합니다.
 */
public class AiInteractionDto {

    // 1. [요청] 백엔드 -> AI 서버
    @Getter
    @Builder
    public static class AiRequest {
        private List<SnapRequestItem> snaps; // 분석할 스냅 리스트
        private int limit; // 추천 받을 개수

        public static AiRequest of(List<SnapRequestItem> snaps, int limit) {
            return AiRequest.builder()
                    .snaps(snaps)
                    .limit(limit)
                    .build();
        }
    }

    @Getter
    @Builder
    public static class SnapRequestItem {
        @JsonProperty("snap_id")
        private Long snapId;
        @JsonProperty("musinsa_items")
        private List<MusinsaItem> musinsaItems; // 스냅에 포함된 무신사 상품들
    }

    @Getter
    @Builder
    public static class MusinsaItem {
        @JsonProperty("musinsa_product_id")
        private Integer musinsaProductId;
        @JsonProperty("major_category")
        private String majorCategory; // 대분류 (AI 필터링용)
        @JsonProperty("sub_category")
        private String subCategory; // 소분류
    }

    // 2. [응답] AI 서버 -> 백엔드
    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AiResponse {
        private List<Recommendation> recommendations;
    }

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Recommendation {
        private Long snapId;
        private List<RecommendedItem> recommendedItems; // 추천된 아이템 그룹
    }

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecommendedItem {
        private Integer musinsaProductId; // 기준이 된 무신사 아이템
        private List<ReplaceItem> replaceItems; // 대체 가능한 내 옷/중고 옷 리스트
    }

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReplaceItem {
        private Integer clothesId; // 추천된 옷 ID
        private Float similarityScore; // 유사도 점수
    }
}
