package com.ssafy.refit.common.email.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 인증 코드 확인 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VerifyCodeResponse {

    private Boolean verified;
    private String message;

    public static VerifyCodeResponse of(Boolean verified) {
        return VerifyCodeResponse.builder()
                .verified(verified)
                .message(verified ? "인증되었습니다." : "인증 코드가 일치하지 않습니다.")
                .build();
    }
}
