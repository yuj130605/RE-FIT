package com.ssafy.refit.domain.fitting.dto.response;

import com.ssafy.refit.domain.fitting.entity.FittingJobClothes;
import lombok.Builder;
import lombok.Getter;

/**
 * 피팅 작업에 사용된 옷 ID 응답 DTO
 * 상세 정보는 프론트엔드에서 /api/clothes/{clothesId}로 조회
 */
@Getter
@Builder
public class FittingJobClothesResponse {

    private Integer clothesId;

    public static FittingJobClothesResponse from(FittingJobClothes fittingJobClothes) {
        return FittingJobClothesResponse.builder()
                .clothesId(fittingJobClothes.getClothes().getClothesId())
                .build();
    }
}
