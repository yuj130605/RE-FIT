package com.ssafy.refit.domain.user.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;
import java.util.List;

/**
 * 사용자 선호 스타일 생성 요청 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class SaveUserPreferenceStylesRequest {

    @NotNull(message = "스타일 ID 목록은 필수입니다.")
    private List<Short> styleIds;
}
