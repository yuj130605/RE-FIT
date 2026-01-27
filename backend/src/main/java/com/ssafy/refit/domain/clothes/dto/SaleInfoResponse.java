package com.ssafy.refit.domain.clothes.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@AllArgsConstructor
public class SaleInfoResponse {
    private Integer salesInfoId;

    private Boolean isBidding;  // 입찰 상태 (0 -> 입찰 중 X, 1 -> 입찰 중 O)

    // 즉시 판매
    private Integer price;

    // 경매
    private Integer currentBid;
    private Integer minimumBid;
    private Integer bidCount;
    private LocalDateTime auctionEndAt;

    private String description;
}