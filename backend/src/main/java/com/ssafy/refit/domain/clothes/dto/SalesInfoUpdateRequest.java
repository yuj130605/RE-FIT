package com.ssafy.refit.domain.clothes.dto;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SalesInfoUpdateRequest {
    private Integer price;        // 즉시판매일 때 사용
    private String description;

    private Integer minimumBid;   // 경매 최소 입찰가
    private LocalDateTime auctionEndAt; // 경매 종료시간
}
