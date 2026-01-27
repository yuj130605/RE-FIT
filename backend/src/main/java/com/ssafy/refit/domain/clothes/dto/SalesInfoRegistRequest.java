package com.ssafy.refit.domain.clothes.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SalesInfoRegistRequest {

    // 선택 정보 (SalesInfo)
    private Integer price;
    private String description;

    // 경매 관련 정보
    private Integer minimumBid;
    private LocalDateTime auctionEndAt;

    @Builder
    public SalesInfoRegistRequest(Integer price, String description,
                                  Integer minimumBid, LocalDateTime auctionEndAt) {
        this.price = price;
        this.description = description;
        this.minimumBid = minimumBid;
        this.auctionEndAt = auctionEndAt;
    }
}
