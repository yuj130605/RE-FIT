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
    private Integer clothesId;
    private String productName;
    private String imageUrl;
    private Integer price;
    private TradeStatus status;
    private String counterpartNickname;
    private Boolean sellerConfirmed;
    private Boolean buyerConfirmed;
    private LocalDateTime tradeConfirmedAt;
    private LocalDateTime createdAt;

    public static TradeHistoryResponse from(Trade trade, String counterpartNickname) {
        return TradeHistoryResponse.builder()
                .tradeId(trade.getTradeId())
                .clothesId(trade.getClothesId())
                .productName(trade.getProductName())
                .imageUrl(trade.getImageUrl())
                .price(trade.getPrice())
                .status(trade.getStatus())
                .counterpartNickname(counterpartNickname)
                .sellerConfirmed(trade.getSellerConfirm())
                .buyerConfirmed(trade.getBuyerConfirm())
                .tradeConfirmedAt(trade.getTradeConfirmedAt())
                .createdAt(trade.getCreatedAt())
                .build();
    }
}
