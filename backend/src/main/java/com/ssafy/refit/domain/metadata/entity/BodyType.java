package com.ssafy.refit.domain.metadata.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * 체형 엔티티
 * 사용자 체형 분류 (예: 마른 체형, 평범한 체형, 근육질 체형 등)
 */
@Entity
@Table(name = "body_types")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class BodyType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "body_type_id", columnDefinition = "TINYINT UNSIGNED")
    private Short bodyTypeId;

    @Column(name = "body_type", nullable = false, unique = true, length = 30)
    private String bodyType;
}
