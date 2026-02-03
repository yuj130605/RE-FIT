package com.ssafy.refit.domain.fitting.dto.response;

import com.ssafy.refit.domain.fitting.entity.FittingJobClothes;
import lombok.Builder;
import lombok.Getter;

/**
 * 피팅 작업에 사용된 옷 정보 응답 DTO
 */
@Getter
@Builder
public class FittingJobClothesResponse {

    private Integer clothesId;
    private String category;
    private String imageUrl;
    private String productName;
    private String size;

    public static FittingJobClothesResponse from(FittingJobClothes fittingJobClothes) {
        var clothes = fittingJobClothes.getClothes();
        return FittingJobClothesResponse.builder()
                .clothesId(clothes.getClothesId())
                .category(clothes.getCategory() != null ? clothes.getCategory().getCategory() : null)
                .imageUrl(clothes.getImageUrl())
                .productName(clothes.getProductName())
                .size(clothes.getSize())
                .build();
    }
}
