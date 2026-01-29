package com.ssafy.refit.domain.clothes.event;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 옷 생성 이벤트
 * 옷 등록 후 AI 분석을 트리거하기 위한 도메인 이벤트
 */
@Getter
@AllArgsConstructor
public class ClothesCreatedEvent {
    private final Integer clothesId;
    private final String imageUrl;
    private final String majorCategory;
    private final String subCategory;
    private final Integer isPrivate;
}
