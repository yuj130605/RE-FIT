package com.ssafy.refit.domain.client.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * AI 서버 /api/v1/closet/analyze 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class ClosetAnalyzeResponseDto {
    private Integer clothesId;
    private List<Float> embeddedVector;
    private List<MatchedMusinsaItem> matchedMusinsaItems;
    private Boolean chromadbSaved; // ChromaDB 저장 성공 여부

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MatchedMusinsaItem {
        private Integer musinsaProductId;
        private Float similarityScore;
        private Integer rank;
    }
}
