package com.ssafy.refit.domain.product.entity;

import com.ssafy.refit.domain.metadata.entity.Category;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 무신사 상품 엔티티
 * 무신사 상품 카탈로그 정보
 */
@Entity
@Table(name = "musinsa_products")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class MusinsaProduct {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    @Column(name = "goods_no", nullable = false, unique = true)
    private Integer goodsNo;

    @Column(name = "product_name", nullable = false)
    private String productName;

    @Column(name = "brand", nullable = false, length = 100)
    private String brand;

    @Column(name = "price", nullable = false)
    private Integer price;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", referencedColumnName = "category_id", columnDefinition = "TINYINT UNSIGNED")
    private Category category;

    @Column(name = "image_url", nullable = false, length = 2048)
    private String imageUrl;

    @Column(name = "embedding", columnDefinition = "json")
    private String embedding;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
