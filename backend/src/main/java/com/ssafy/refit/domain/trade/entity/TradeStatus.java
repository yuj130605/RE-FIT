package com.ssafy.refit.domain.trade.entity;

/**
 * 거래 상태 열거형
 */
public enum TradeStatus {
    TRADING,    // 거래 진행 중
    CONFIRMED,  // 거래 완료
    CANCELED    // 거래 취소
}
