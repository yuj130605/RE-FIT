package com.ssafy.refit.domain.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 로그인 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginResponse {

    private String accessToken;
    private Integer userId;
    private String email;
    private String nickname;
    private boolean needsOnboarding;  // 프로필(키, 몸무게, 성별, 체형정보) 미완성 여부
}
