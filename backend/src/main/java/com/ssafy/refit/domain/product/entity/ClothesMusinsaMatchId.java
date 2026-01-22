package com.ssafy.refit.domain.product.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;

/**
 * 옷-무신사 매칭 복합키
 */
@Embeddable
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@EqualsAndHashCode
public class ClothesMusinsaMatchId implements Serializable {

    @Column(name = "clothes_id")
    private Integer clothesId;

    @Column(name = "musinsa_product_id")
    private Integer musinsaProductId;
}
