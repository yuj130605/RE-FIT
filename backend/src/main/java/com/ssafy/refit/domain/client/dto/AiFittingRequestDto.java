package com.ssafy.refit.domain.client.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * AI 서버 /api/v1/fitting/simulate 요청 DTO
 */
@Getter
@AllArgsConstructor
@NoArgsConstructor
public class AiFittingRequestDto {
    private String avatarImgUrl;
    private List<ClothingItem> clothingItems;
}
