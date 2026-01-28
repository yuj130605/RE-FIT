package com.ssafy.refit.domain.user.dto;

import com.ssafy.refit.domain.user.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * AI 서버로 아바타 생성 요청을 보낼 때 사용하는 DTO
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiAvatarRequest {

    private Integer userId;
    private String gender;
    private Float height;
    private Float weight;
    private Short bodyTypeId;
    private String imgBase64;

    /**
     * @param base64Image base64로 인코딩된 이미지 파일
     */
    public static AiAvatarRequest of(User user, String base64Image) {
        return AiAvatarRequest.builder()
                .userId(user.getUserId())
                .gender(user.getGender() != null ? user.getGender().name() : null)
                .height(user.getHeight())
                .weight(user.getWeight())
                .bodyTypeId(user.getBodyType() != null ? user.getBodyType().getBodyTypeId() : null)
                .imgBase64(base64Image)
                .build();
    }
}
