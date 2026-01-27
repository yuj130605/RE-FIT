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

    @Column(name = "nickname", nullable = false, unique = true, length = 50)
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
    private String avatarUrl = "(**default_url**)";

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
        if (nickname != null) {
            this.nickname = nickname;
        }
        if (gender != null) {
            this.gender = gender;
        }
        if (height != null) {
            this.height = height;
        }
        if (weight != null) {
            this.weight = weight;
        }
        if (bodyType != null) {
            this.bodyType = bodyType;
        }
    }

    /**
     * 소셜 정보 업데이트 (계정 연동)
     */
    public void updateSocialInfo(String provider, String providerId) {
        this.provider = provider;
        this.providerId = providerId;
    }
}
