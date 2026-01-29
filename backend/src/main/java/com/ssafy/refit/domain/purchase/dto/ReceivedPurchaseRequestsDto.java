package com.ssafy.refit.domain.purchase.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * 의류 소유자가 받은 구매 요청 목록 응답 DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReceivedPurchaseRequestsDto {

    /**
     * 의류 ID
     */
    private Integer clothesId;

    /**
     * 의류명
     */
    private String productName;

    /**
     * 의류 이미지 URL
     */
    private String imageUrl;

    /**
     * 구매 요청 리스트
     */
    private List<PurchaseRequestDto> requests;

    /**
     * 전체 요청 개수
     */
    private Integer totalCount;
}
