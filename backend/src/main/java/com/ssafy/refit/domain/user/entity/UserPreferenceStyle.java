package com.ssafy.refit.domain.user.entity;

import com.ssafy.refit.domain.metadata.entity.Style;
import jakarta.persistence.*;
import lombok.*;

/**
 * 사용자 선호 스타일 엔티티
 * 사용자와 스타일 간 다대다 관계를 위한 조인 테이블
 */
@Entity
@Table(name = "user_preference_styles")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class UserPreferenceStyle {

    @EmbeddedId
    private UserPreferenceStyleId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("userId")
    @JoinColumn(name = "user_id", referencedColumnName = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("styleId")
    @JoinColumn(name = "style_id", referencedColumnName = "style_id", columnDefinition = "TINYINT UNSIGNED")
    private Style style;
}
