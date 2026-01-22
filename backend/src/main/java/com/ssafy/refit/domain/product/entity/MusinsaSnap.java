package com.ssafy.refit.domain.product.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 무신사 스냅 엔티티
 * 무신사 패션 스냅 사진 정보
 */
@Entity
@Table(name = "musinsa_snaps")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class MusinsaSnap {

    @Id
    @Column(name = "snap_id")
    private Long snapId;

    @Column(name = "url", nullable = false, length = 2048)
    private String url;

    @Enumerated(EnumType.STRING)
    @Column(name = "gender")
    private SnapGender gender;

    @Column(name = "height")
    private Integer height;

    @Column(name = "weight")
    private Integer weight;

    @Column(name = "model_spec", length = 100)
    private String modelSpec;

    @Column(name = "tags", columnDefinition = "json")
    private String tags;

    @Column(name = "image_urls", columnDefinition = "json")
    private String imageUrls;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
