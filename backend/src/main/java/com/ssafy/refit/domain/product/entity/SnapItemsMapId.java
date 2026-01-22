package com.ssafy.refit.domain.product.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;

/**
 * 스냅 아이템 매핑 복합키
 */
@Embeddable
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@EqualsAndHashCode
public class SnapItemsMapId implements Serializable {

    @Column(name = "snap_id")
    private Long snapId;

    @Column(name = "musinsa_product_id")
    private Integer musinsaProductId;
}
