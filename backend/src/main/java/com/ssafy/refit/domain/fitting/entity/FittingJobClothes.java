package com.ssafy.refit.domain.fitting.entity;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import jakarta.persistence.*;
import lombok.*;

/**
 * 피팅 작업에 사용된 옷 (중간 테이블)
 */
@Entity
@Table(name = "fitting_job_clothes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class FittingJobClothes {

    @EmbeddedId
    private FittingJobClothesId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("fittingJobId")
    @JoinColumn(name = "fitting_job_id")
    private FittingJob fittingJob;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("clothesId")
    @JoinColumn(name = "clothes_id")
    private Clothes clothes;

    /**
     * 정적 팩토리 메서드
     */
    public static FittingJobClothes create(FittingJob fittingJob, Clothes clothes) {
        FittingJobClothesId id = new FittingJobClothesId(fittingJob.getId(), clothes.getClothesId());
        return FittingJobClothes.builder()
                .id(id)
                .fittingJob(fittingJob)
                .clothes(clothes)
                .build();
    }
}
