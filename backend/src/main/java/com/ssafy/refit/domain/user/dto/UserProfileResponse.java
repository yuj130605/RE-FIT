package com.ssafy.refit.domain.user.dto;

import com.ssafy.refit.domain.user.entity.Gender;
import com.ssafy.refit.domain.user.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 사용자 프로필 조회 응답 DTO
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProfileResponse {

    private Integer userId;
    private String email;
    private String nickname;
    private Gender gender;
    private Float height;
    private Float weight;
    private Short bodyTypeId;
    private String bodyTypeName;
    private String avatarUrl;
    private String provider;
    private LocalDateTime createdAt;

    public static UserProfileResponse from(User user, boolean isOwnProfile) {
        UserProfileResponseBuilder builder = UserProfileResponse.builder()
                .userId(user.getUserId())
                .nickname(user.getNickname())
                .gender(user.getGender())
                .height(user.getHeight())
                .weight(user.getWeight())
                .bodyTypeId(user.getBodyType() != null ? user.getBodyType().getBodyTypeId() : null)
                .bodyTypeName(user.getBodyType() != null ? user.getBodyType().getBodyType() : null);

        // 본인 프로필인 경우
        if (isOwnProfile) {
            builder.email(user.getEmail())
                    .avatarUrl(user.getAvatarUrl() != null ? user.getAvatarUrl() + "?t=" + System.currentTimeMillis()
                            : null)
                    .provider(user.getProvider())
                    .createdAt(user.getCreatedAt());
        } else {
            builder.avatarUrl(
                    user.getAvatarUrl() != null ? user.getAvatarUrl() + "?t=" + System.currentTimeMillis() : null);
        }

        return builder.build();
    }
}
