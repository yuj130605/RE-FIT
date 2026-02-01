package com.ssafy.refit.domain.clothes.dto;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SalesInfoUpdateRequest {
    private Integer price;        // 판매희망 가격 (참고용)
    private String description;
}
