package com.ssafy.refit.domain.clothes.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * 추가 옷 이미지 엔티티
 * 옷의 추가 이미지들
 */
@Entity
@Table(name = "added_clothes_images")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class AddedClothesImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "image_id")
    private Long imageId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clothes_id", referencedColumnName = "clothes_id", nullable = false)
    private Clothes clothes;

    @Column(name = "image_url", nullable = false, length = 2048)
    private String imageUrl;

    public void updateImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
