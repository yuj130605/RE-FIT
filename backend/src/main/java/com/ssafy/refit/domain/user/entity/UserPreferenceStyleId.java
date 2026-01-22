package com.ssafy.refit.domain.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

import java.io.Serializable;

/**
 * 사용자 선호 스타일 복합키
 */
@Embeddable
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@EqualsAndHashCode
public class UserPreferenceStyleId implements Serializable {

    @Column(name = "user_id")
    private Integer userId;

    @Column(name = "style_id", columnDefinition = "TINYINT UNSIGNED")
    private Short styleId;
}
