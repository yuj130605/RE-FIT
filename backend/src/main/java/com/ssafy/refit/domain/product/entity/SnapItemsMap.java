package com.ssafy.refit.domain.product.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * 스냅 아이템 매핑 엔티티
 * 스냅과 무신사 상품 간 다대다 관계를 위한 조인 테이블
 */
@Entity
@Table(name = "snap_items_map")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class SnapItemsMap {

    @EmbeddedId
    private SnapItemsMapId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("snapId")
    @JoinColumn(name = "snap_id", referencedColumnName = "snap_id")
    private MusinsaSnap snap;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("musinsaProductId")
    @JoinColumn(name = "musinsa_product_id", referencedColumnName = "id")
    private MusinsaProduct product;
}
