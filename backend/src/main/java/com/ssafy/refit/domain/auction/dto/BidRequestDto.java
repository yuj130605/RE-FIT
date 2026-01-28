package com.ssafy.refit.domain.auction.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 입찰 요청 DTO
 * 경매 진행 중인 옷에 입찰할 때 사용
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BidRequestDto {

    /**
     * 입찰 가격
     * 현재 입찰가(currentBid)보다 높아야 함
     */
    @NotNull(message = "입찰 가격은 필수입니다.")
    @Positive(message = "입찰 가격은 양수여야 합니다.")
    private Integer bidPrice;
}
