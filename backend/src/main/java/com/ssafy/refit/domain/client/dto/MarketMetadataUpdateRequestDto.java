package com.ssafy.refit.domain.client.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * AI 서버 /api/v1/market/{clothesId}/metadata 요청 DTO
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MarketMetadataUpdateRequestDto {
    private Integer price;
    private Boolean isPrivate;
    private String size;
    private String name;
    private String category;
    private String subCategory;
}
