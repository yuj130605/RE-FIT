package com.ssafy.refit.domain.client.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * AI 피팅용 옷 아이템 정보
 */
@Getter
@AllArgsConstructor
@NoArgsConstructor
public class ClothingItem {
    private String category;
    private String imageUrl;
}
