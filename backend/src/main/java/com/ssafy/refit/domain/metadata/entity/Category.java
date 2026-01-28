package com.ssafy.refit.domain.metadata.entity;

import jakarta.persistence.*;
import lombok.*;

/**
 * 카테고리 엔티티 (계층형 구조)
 * 상품 및 옷 분류를 위한 카테고리
 */
@Entity
@Table(name = "categories")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "category_id", columnDefinition = "TINYINT UNSIGNED")
    private Short categoryId;

    @Column(name = "category", nullable = false, unique = true, length = 30)
    private String category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id", referencedColumnName = "category_id", columnDefinition = "TINYINT UNSIGNED")
    private Category parent;
}
