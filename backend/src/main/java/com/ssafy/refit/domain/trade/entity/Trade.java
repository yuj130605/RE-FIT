package com.ssafy.refit.domain.trade.entity;

import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 거래 엔티티
 * 판매자와 구매자 간의 거래 정보
 */
@Entity
@Table(name = "trades")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Trade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "trade_id")
    private Long tradeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seller_id", referencedColumnName = "user_id")
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buyer_id", referencedColumnName = "user_id")
    private User buyer;

    @Column(name = "seller_confirm", nullable = false, columnDefinition = "TINYINT")
    @Builder.Default
    private Boolean sellerConfirm = false;

    @Column(name = "buyer_confirm", nullable = false, columnDefinition = "TINYINT")
    @Builder.Default
    private Boolean buyerConfirm = false;

    @Column(name = "price", nullable = false)
    private Integer price;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    @Builder.Default
    private TradeStatus status = TradeStatus.TRADING;

    @Column(name = "trade_confirmed_at")
    private LocalDateTime tradeConfirmedAt;

    @Column(name = "clothes_id")
    private Integer clothesId;  // 거래 대상 의류 ID

    @Column(name = "image_url", length = 2048)
    private String imageUrl;

    @Column(name = "product_name", length = 100)
    private String productName;

    @Column(name = "size", length = 30)
    private String size;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    // 비즈니스 로직 메서드 //

    public void confirmSeller() {
        this.sellerConfirm = true;
    }

    public void confirmBuyer() {
        this.buyerConfirm = true;
    }

    public void cancelTrade() {
        this.status = TradeStatus.CANCELED;
    }

    /**
     * 양쪽 모두 확인했는지 체크
     */
    public boolean isCompleted() {
        return this.sellerConfirm && this.buyerConfirm;
    }

    /**
     * 거래 완료 처리 (양쪽 확인 완료 시 호출)
     */
    public void complete() {
        if (!this.isCompleted()) {
            throw new IllegalStateException("양쪽 모두 확인해야 거래가 완료됩니다.");
        }
        this.status = TradeStatus.CONFIRMED;
        this.tradeConfirmedAt = LocalDateTime.now();
    }
}
