package com.ssafy.refit.domain.client.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * AI 서버 /api/v1/market/{clothesId}/metadata 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class MarketMetadataUpdateResponseDto {
    private Boolean success;
    private Integer clothesId;
    private List<String> updatedFields;
}
