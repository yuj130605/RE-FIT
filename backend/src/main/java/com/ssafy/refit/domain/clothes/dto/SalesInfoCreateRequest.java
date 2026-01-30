package com.ssafy.refit.domain.clothes.dto;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.Future;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SalesInfoCreateRequest {
    /**
     * 판매 희망 가격
     * (즉시 거래 / 경매 공통)
     */
    private Integer price;

    /**
     * 판매 설명
     */
    private String description;

    /**
     * 최소 입찰가 (경매 시)
     */
    private Integer minimumBid;

    /**
     * 경매 종료 시각
     */
    @Future(message = "경매 종료 시각은 현재 시각보다 미래여야 합니다.")
    @JsonFormat(shape = JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd HH:mm:ss", timezone = "Asia/Seoul")
    private LocalDateTime auctionEndAt;
}
