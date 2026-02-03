package com.ssafy.refit.domain.clothes.dto;

import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SalesInfoUpdateRequest {
    private Integer price;        // 판매희망 가격 (참고용)
    @Size(max = 1000, message = "설명은 1000자 이하여야 합니다.")
    private String description;
}
