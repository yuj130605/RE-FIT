package com.ssafy.refit.domain.client.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * AI 서버 /api/v1/closet/analyze 요청 DTO
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClosetAnalyzeRequestDto {
    private Integer clothesId;
    private String imageUrl;
    private String majorCategory;
    private String subCategory;

    @JsonProperty("is_private")
    private Integer isPrivate;
}
