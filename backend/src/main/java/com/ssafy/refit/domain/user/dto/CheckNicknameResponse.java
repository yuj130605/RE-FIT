package com.ssafy.refit.domain.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 닉네임 중복 확인 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CheckNicknameResponse {

    private Boolean available;
    private String message;

    public static CheckNicknameResponse of(Boolean available) {
        return CheckNicknameResponse.builder()
                .available(available)
                .message(available ? "사용 가능한 닉네임입니다." : "이미 사용 중인 닉네임입니다.")
                .build();
    }
}
