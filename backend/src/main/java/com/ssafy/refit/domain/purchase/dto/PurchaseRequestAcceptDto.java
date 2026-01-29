package com.ssafy.refit.domain.purchase.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.Future;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 구매 요청 수락 DTO
 * 옷 소유자가 구매 요청을 수락할 때 즉시 거래 또는 경매 시작을 선택
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseRequestAcceptDto {

    /**
     * 경매 시작 여부
     * true: 경매 시작, false: 즉시 거래
     */
    private boolean auction;

    /**
     * 경매 종료 시각
     * auction=true일 때 필수
     */
    @Future(message = "경매 종료 시각은 현재 시각보다 미래여야 합니다.")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime auctionEndAt;
}
