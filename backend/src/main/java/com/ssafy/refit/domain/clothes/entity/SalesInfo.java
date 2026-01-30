package com.ssafy.refit.domain.clothes.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * 판매 정보 엔티티
 * 옷의 판매 관련 정보 (즉시 구매 및 경매)
 */
@Entity
@Table(name = "sales_infos")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class SalesInfo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "sales_info_id")
    private Integer salesInfoId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clothes_id", referencedColumnName = "clothes_id", nullable = false)
    private Clothes clothes;

    @Column(name = "price")
    private Integer price; // 판매 희망 가격

    @Column(name = "description", columnDefinition = "TEXT")
    private String description; // 판매 설명

    @Column(name = "is_bidding", nullable = false, columnDefinition = "TINYINT")
    @Builder.Default
    private Boolean isBidding = false; // 경매 여부

    @Column(name = "current_bid")
    private Integer currentBid; // 현재 입찰가

    @Column(name = "minimum_bid")
    private Integer minimumBid; // 최소 입찰가

    @Column(name = "bid_count")
    private Integer bidCount; // 입찰 횟수

    @Column(name = "auction_end_at")
    private LocalDateTime auctionEndAt; // 경매 종료 시간

    public void updateInfo(
            Integer price,
            String description,
            Integer minimumBid,
            LocalDateTime auctionEndAt) {
        if (price != null)
            this.price = price;
        if (description != null)
            this.description = description;
        if (minimumBid != null)
            this.minimumBid = minimumBid;
        if (auctionEndAt != null)
            this.auctionEndAt = auctionEndAt;
    }

    /**
     * 경매를 시작합니다.
     *
     * @param minimumBid   최소 입찰가 (첫 구매 요청 제안 가격)
     * @param auctionEndAt 경매 종료 시각
     */
    public void startAuction(Integer minimumBid, LocalDateTime auctionEndAt) {
        this.isBidding = true;
        this.minimumBid = minimumBid;
        this.currentBid = minimumBid;
        this.bidCount = 1; // 첫 입찰자(구매 요청자)
        this.auctionEndAt = auctionEndAt;
    }

    /**
     * 새로운 입찰 시 현재 입찰가와 입찰 횟수를 업데이트합니다.
     *
     * @param newBidPrice 새로운 입찰 가격
     */
    public void updateBid(Integer newBidPrice) {
        this.currentBid = newBidPrice;
        this.bidCount = (this.bidCount != null ? this.bidCount : 0) + 1;
    }

    /**
     * 경매를 종료하고 입찰 정보를 초기화 (스케줄러용)
     */
    public void closeAuction() {
        this.isBidding = false;
        this.currentBid = null;
        this.bidCount = 0;
        this.minimumBid = null;
        this.auctionEndAt = null;
    }
}
