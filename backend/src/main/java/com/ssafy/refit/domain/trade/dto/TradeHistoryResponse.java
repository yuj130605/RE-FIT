package com.ssafy.refit.domain.trade.dto;

import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class TradeHistoryResponse {
    private Long tradeId;
    private String productName;
    private String imageUrl;
    private Integer price;
    private TradeStatus status;
    private String counterpartNickname; // 상대방 닉네임 (판매 내역이면 구매자, 구매 내역이면 판매자)
    private LocalDateTime tradeConfirmedAt; // 거래 확정일
    private LocalDateTime createdAt; // 거래 생성일

    public static TradeHistoryResponse from(Trade trade, String counterpartNickname) {
        return TradeHistoryResponse.builder()
                .tradeId(trade.getTradeId())
                .productName(trade.getProductName())
                .imageUrl(trade.getImageUrl())
                .price(trade.getPrice())
                .status(trade.getStatus())
                .counterpartNickname(counterpartNickname)
                .tradeConfirmedAt(trade.getTradeConfirmedAt())
                .createdAt(trade.getCreatedAt())
                .build();
    }
}
