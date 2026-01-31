package com.ssafy.refit.domain.clothes.dto;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

import jakarta.validation.constraints.Future;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SalesInfoCreateRequest {
    /**
     * 판매 희망 가격
     * (즉시 거래 / 경매 공통)
     */
    private Integer price;

    /**
     * 판매 설명
     */
    private String description;
}
