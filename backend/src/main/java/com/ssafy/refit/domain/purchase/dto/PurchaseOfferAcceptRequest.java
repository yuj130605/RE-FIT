package com.ssafy.refit.domain.purchase.dto;

import jakarta.validation.constraints.Future;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 구매 요청 수락 DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOfferAcceptRequest {

    /**
     * 경매 종료 시각
     */
    @Future(message = "경매 종료 시각은 현재 시각보다 미래여야 합니다.")
    private LocalDateTime auctionEndAt;
}
