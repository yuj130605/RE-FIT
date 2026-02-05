package com.ssafy.refit.domain.clothes.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 추가 이미지 정보를 담는 DTO
 * 이미지 ID와 URL을 함께 제공합니다.
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AddedImageDto {
    private Long imageId;
    private String imageUrl;
}
