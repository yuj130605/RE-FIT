package com.ssafy.refit.domain.clothes.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class SalesInfoUpdateRequest {
    @Min(value = 0, message = "가격은 0원 이상이어야 합니다.")
    @Max(value = 2100000000, message = "가격은 21억 원 이하여야 합니다.")
    private Integer price;        // 판매희망 가격 (참고용)

    @Size(max = 1000, message = "설명은 1000자 이하여야 합니다.")
    private String description;
}
