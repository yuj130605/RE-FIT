package com.ssafy.refit.domain.clothes.entity;

import com.ssafy.refit.domain.metadata.entity.Style;
import jakarta.persistence.*;
import lombok.*;

/**
 * 옷 - 스타일 매핑 엔티티
 * 옷과 스타일 간 다대다 관계를 위한 조인 테이블
 */
@Entity
@Table(name = "clothes_styles")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class ClothesStyle {

    @EmbeddedId
    private ClothesStyleId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("clothesId")
    @JoinColumn(name = "clothes_id", referencedColumnName = "clothes_id")
    private Clothes clothes;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("styleId")
    @JoinColumn(name = "style_id", referencedColumnName = "style_id", columnDefinition = "TINYINT UNSIGNED")
    private Style style;

    /**
     * Clothes - Style 매핑 생성용 팩토리 메서드
     */
    public static ClothesStyle of(Clothes clothes, Style style) {
        return ClothesStyle.builder()
                .id(new ClothesStyleId(
                        clothes.getClothesId(),
                        style.getStyleId()
                ))
                .clothes(clothes)
                .style(style)
                .build();
    }
}
