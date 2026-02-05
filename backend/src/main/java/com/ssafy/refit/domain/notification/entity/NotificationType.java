package com.ssafy.refit.domain.notification.entity;

/**
 * 알림 타입 열거형
 */
public enum NotificationType {
    /**
     * 구매 제안을 받았을 때
     */
    PURCHASE_OFFER,

    /**
     * 최고 입찰자가 변경되어 이전 최고 입찰자가 밀려났을 때
     */
    BID_OUTBID,

    /**
     * 가상 아바타 생성 완료
     */
    AVATAR_COMPLETE,

    /**
     * 가상 피팅 완료
     */
    FITTING_COMPLETE,

    /**
     * 판매자가 거래 확정
     */
    TRADE_SELLER_CONFIRMED,

    /**
     * 구매자가 거래 확정
     */
    TRADE_BUYER_CONFIRMED,

    /**
     * 거래 최종 완료
     */
    TRADE_COMPLETED,

    /**
     * 경매 낙찰
     */
    AUCTION_WON,

    /**
     * 거래 취소됨
     */
    TRADE_CANCELLED,

    /**
     * 구매요청 취소됨 (판매자에게)
     */
    PURCHASE_REQUEST_CANCELLED,

    /**
     * 경매 종료됨 (판매자에게)
     */
    AUCTION_ENDED_SELLER,

    /**
     * 구매요청 거절됨 (구매자에게)
     */
    PURCHASE_REQUEST_REJECTED
}
