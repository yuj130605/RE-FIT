package com.ssafy.refit.domain.user.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 회원 탈퇴 요청 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class DeleteAccountRequest {

    private String password;  // 일반 계정: 필수, OAuth 계정: 선택
}
