package com.ssafy.refit.domain.metadata.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * 스타일 엔티티
 * 패션 스타일 분류 (예: 캐주얼, 스트릿, 미니멀 등)
 */
@Entity
@Table(name = "styles")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Style {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "style_id", columnDefinition = "TINYINT UNSIGNED")
    private Short styleId;

    @Column(name = "style", nullable = false, unique = true, length = 30)
    private String style;
}
