package com.ssafy.refit.domain.fitting.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;

/**
 * FittingJobClothes 복합 키
 */
@Embeddable
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@EqualsAndHashCode
public class FittingJobClothesId implements Serializable {

    @Column(name = "fitting_job_id")
    private Long fittingJobId;

    @Column(name = "clothes_id")
    private Integer clothesId;
}
