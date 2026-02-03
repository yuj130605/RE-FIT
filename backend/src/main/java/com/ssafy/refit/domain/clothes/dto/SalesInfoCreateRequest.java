package com.ssafy.refit.domain.clothes.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SalesInfoCreateRequest {
    /**
     * 판매 희망 가격
     * (즉시 거래 / 경매 공통)
     */
    @Min(value = 0, message = "가격은 0원 이상이어야 합니다.")
    @Max(value = 2100000000, message = "가격은 21억 원 이하여야 합니다.")
    private Integer price;

    /**
     * 판매 설명
     */
    @Size(max = 1000, message = "설명은 1000자 이하여야 합니다.")
    private String description;
}
