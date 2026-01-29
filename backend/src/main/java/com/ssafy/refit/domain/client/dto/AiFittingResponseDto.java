package com.ssafy.refit.domain.client.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * AI 서버 /api/v1/fitting/simulate 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class AiFittingResponseDto {
    private String resultImageUrl;
}
