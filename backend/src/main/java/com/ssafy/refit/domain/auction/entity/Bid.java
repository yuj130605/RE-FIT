package com.ssafy.refit.domain.auction.entity;

import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 입찰 엔티티
 * 경매 방식 판매의 입찰 정보
 */
@Entity
@Table(name = "bids")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Bid {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "bid_id")
    private Long bidId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sales_info_id", referencedColumnName = "sales_info_id", nullable = false)
    private SalesInfo salesInfo; // 판매 정보

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bidder_id", referencedColumnName = "user_id", nullable = false)
    private User bidder; // 입찰자

    @Column(name = "bid_price", nullable = false)
    private Integer bidPrice; // 입찰 가격

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
