package com.ssafy.refit.domain.clothes.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;

/**
 * 옷 스타일 복합키
 */
@Embeddable
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@EqualsAndHashCode
public class ClothesStyleId implements Serializable {

    @Column(name = "clothes_id")
    private Integer clothesId;

    @Column(name = "style_id", columnDefinition = "TINYINT UNSIGNED")
    private Short styleId;
}
