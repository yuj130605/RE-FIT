package com.ssafy.refit.domain.clothes.dto;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SalesInfoUpdateRequest {
    private Integer price;        // 판매희망 가격 (참고용)
    private String description;

    private LocalDateTime auctionEndAt; // 경매 종료시간
}
