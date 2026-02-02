package com.ssafy.refit.domain.purchase.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 구매 요청 생성 DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOfferCreateRequest {

    /**
     * 제안 가격
     */
    @NotNull(message = "제안 가격은 필수입니다.")
    @Positive(message = "제안 가격은 양수여야 합니다.")
    private Integer offerPrice;
}
