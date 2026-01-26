package com.ssafy.refit.domain.purchase.entity;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

/**
 * 구매 희망 요청 엔티티
 * 사용자가 다른 사용자의 옷에 대해 구매 희망 의사를 표시
 */
@Entity
@Table(name = "purchase_requests")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class PurchaseRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "request_id")
    private Long requestId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clothes_id", referencedColumnName = "clothes_id", nullable = false)
    private Clothes clothes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offer_id", referencedColumnName = "user_id", nullable = false)
    private User offerer; // 구매 제안자

    @Column(name = "offer_price", nullable = false)
    private Integer offerPrice; // 제안 가격
}
