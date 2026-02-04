package com.ssafy.refit.domain.user.entity;

import com.ssafy.refit.domain.metadata.entity.BodyType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 사용자 엔티티
 * OAuth 로그인 지원
 */
@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Integer userId;

    @Column(name = "email", nullable = false, unique = true)
    private String email;

    @Column(name = "password")
    private String password;

    @Column(name = "nickname", unique = true, length = 10)
    private String nickname;

    @Enumerated(EnumType.STRING)
    @Column(name = "gender", length = 1)
    private Gender gender;

    @Column(name = "height")
    private Float height;

    @Column(name = "weight")
    private Float weight;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "body_type_id", referencedColumnName = "body_type_id")
    private BodyType bodyType;

    @Column(name = "avatar_url", nullable = false, length = 2048)
    @Builder.Default
    private String avatarUrl = "https://refit-image-bucket.s3.ap-northeast-2.amazonaws.com/refit/image/avatars/M2.png";

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false)
    @Builder.Default
    private Role role = Role.ROLE_USER;

    @Column(name = "provider", length = 20)
    private String provider; // oauth 제공자

    @Column(name = "provider_id", unique = true)
    private String providerId; // oauth 제공 ID

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * 비밀번호 변경
     */
    public void changePassword(String newPassword) {
        this.password = newPassword;
    }

    /**
     * 프로필 업데이트
     */
    public void updateProfile(String nickname, Gender gender, Float height, Float weight, BodyType bodyType) {
        boolean shouldResetAvatar = false;

        if (nickname != null) {
            this.nickname = nickname;
        }

        // 성별이 변경된 경우 체크
        if (gender != null && this.gender != gender) {
            this.gender = gender;
            // 성별이 변경되어도 아바타를 초기화하지 않음 (사용자 요청)
            // shouldResetAvatar = true;
        }

        if (height != null) {
            this.height = height;
        }

        if (weight != null) {
            this.weight = weight;
        }

        // 체형이 변경된 경우 체크 (기존 체형이 null이거나 ID가 다른 경우)
        if (bodyType != null) {
            if (this.bodyType == null || !this.bodyType.getBodyTypeId().equals(bodyType.getBodyTypeId())) {
                this.bodyType = bodyType;
                // 체형이 변경되어도 아바타를 초기화하지 않음 (사용자 요청)
                // shouldResetAvatar = true;
            }
        }

        // 성별이 변경되었다면 아바타 이미지도 해당 기본값으로 변경
        if (shouldResetAvatar) {
            resetAvatarToDefault();
        }
    }

    /**
     * 소셜 정보 업데이트 (계정 연동)
     */
    public void updateSocialInfo(String provider, String providerId) {
        this.provider = provider;
        this.providerId = providerId;
    }

    /**
     * 아바타 이미지 업데이트
     */
    public void updateAvatarImg(String avatarUrl) {
        if (avatarUrl != null && !avatarUrl.isBlank()) {
            this.avatarUrl = avatarUrl;
        }
    }

    /**
     * 아바타를 성별, 체형에 따른 기본값으로 리셋
     * URL 형식: {gender}{bodyTypeId}.png
     * 예: M1.png, W3.png (F → W로 변환)
     */
    public void resetAvatarToDefault() {
        // 성별에 따른 코드 변환: M → M, F → W
        String genderCode = "M"; // 기본값
        if (this.gender != null) {
            genderCode = this.gender == Gender.F ? "W" : "M";
        }

        // 체형ID가 null이면 2(보통 체형)를 기본값으로 사용
        Short bodyTypeId = this.bodyType != null ? this.bodyType.getBodyTypeId() : 2;

        // URL 생성: {gender}{bodyTypeId}.png
        String filename = genderCode + bodyTypeId + ".png";
        this.avatarUrl = String.format(
                "https://refit-image-bucket.s3.ap-northeast-2.amazonaws.com/refit/image/avatars/%s",
                filename);
    }

}
