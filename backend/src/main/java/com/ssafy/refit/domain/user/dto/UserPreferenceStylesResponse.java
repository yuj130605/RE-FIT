package com.ssafy.refit.domain.user.dto;

import com.ssafy.refit.domain.user.entity.UserPreferenceStyle;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * 사용자 선호 스타일 조회 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserPreferenceStylesResponse {

    private List<Short> styleIds;
    private List<String> styleNames;

    public static UserPreferenceStylesResponse from(List<UserPreferenceStyle> styles) {
        List<Short> ids = new ArrayList<>();
        List<String> names = new ArrayList<>();
        
        if (styles != null) {
            for (UserPreferenceStyle style : styles) {
                ids.add(style.getStyle().getStyleId());
                names.add(style.getStyle().getStyle());
            }
        }
        
        return UserPreferenceStylesResponse.builder()
                .styleIds(ids)
                .styleNames(names)
                .build();
    }
}
