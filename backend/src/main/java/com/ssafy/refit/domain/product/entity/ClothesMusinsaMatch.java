package com.ssafy.refit.domain.product.entity;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import jakarta.persistence.*;
import lombok.*;

/**
 * 옷-무신사 매칭 엔티티
 * AI 유사도 기반 옷과 무신사 상품 간 매칭 정보
 */
@Entity
@Table(name = "clothes_musinsa_matches")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class ClothesMusinsaMatch {

    @EmbeddedId
    private ClothesMusinsaMatchId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("clothesId")
    @JoinColumn(name = "clothes_id", referencedColumnName = "clothes_id")
    private Clothes clothes;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("musinsaProductId")
    @JoinColumn(name = "musinsa_product_id", referencedColumnName = "id")
    private MusinsaProduct product;

    @Column(name = "similarity_score")
    private Float similarityScore;

    @Column(name = "`rank`")
    private Byte rank;
}
