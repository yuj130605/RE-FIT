package com.ssafy.refit.domain.user.dto;

import com.ssafy.refit.domain.user.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 회원가입 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SignupResponse {

    private Integer userId;
    private String email;
    private String nickname;
    private LocalDateTime createdAt;

    /**
     * User 엔티티로부터 응답 DTO 생성
     */
    public static SignupResponse from(User user) {
        return SignupResponse.builder()
                .userId(user.getUserId())
                .email(user.getEmail())
                .nickname(user.getNickname())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
