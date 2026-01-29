package com.ssafy.refit.domain.user.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * AI 서버로부터 아바타 생성 결과를 받을 때 사용하는 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
public class AiAvatarResponse {

    private Integer userId;
    private String avatarImgUrl;
}
