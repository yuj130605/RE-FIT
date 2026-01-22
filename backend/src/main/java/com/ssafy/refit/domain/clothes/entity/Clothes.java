package com.ssafy.refit.domain.clothes.entity;

import com.ssafy.refit.domain.common.entity.Category;
import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 옷 엔티티
 * 사용자 옷장의 옷 정보
 */
@Entity
@Table(name = "clothes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Clothes {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "clothes_id")
    private Integer clothesId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", referencedColumnName = "user_id")
    private User owner;

    @Column(name = "product_name", nullable = false, length = 100)
    private String productName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", referencedColumnName = "category_id")
    private Category category;

    @Column(name = "size", nullable = false, length = 30)
    private String size; // 의류 사이즈(상의, 하의 (M, L, XL 등), 신발(250, 260, 270 등))

    @Column(name = "purchase_price")
    private Integer purchasePrice; // 구매 가격

    @Column(name = "purchased_at")
    private LocalDateTime purchasedAt; // 구매 일자

    @Column(name = "image_url", nullable = false, length = 2048)
    private String imageUrl;

    @Column(name = "is_selling", nullable = false, columnDefinition = "TINYINT")
    @Builder.Default
    private Boolean isSelling = false;

    @Column(name = "embedding", columnDefinition = "json")
    private String embedding;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
