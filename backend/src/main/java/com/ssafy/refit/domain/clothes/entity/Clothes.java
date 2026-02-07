package com.ssafy.refit.domain.clothes.entity;

import com.ssafy.refit.domain.metadata.entity.Category;
import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * 옷 엔티티
 * 사용자 옷장의 옷 정보
 */
@Entity
@Table(name = "clothes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Clothes {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "clothes_id")
    private Integer clothesId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", referencedColumnName = "user_id")
    private User owner;

    @Column(name = "product_name", length = 100)
    private String productName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", referencedColumnName = "category_id", nullable = false)
    private Category category;

    @Column(name = "size", length = 30)
    private String size; // 의류 사이즈(상의, 하의 (M, L, XL 등), 신발(250, 260, 270 등))

    @Column(name = "purchase_price")
    private Integer purchasePrice; // 구매 가격

    @Column(name = "purchased_at")
    private LocalDateTime purchasedAt; // 구매 일자

    @Column(name = "image_url", nullable = false, length = 2048)
    private String imageUrl;

    @Column(name = "wishlist_count", nullable = false)
    @Builder.Default
    private Integer wishlistCount = 0; // 찜 개수

    @Column(name = "is_private", nullable = false, columnDefinition = "TINYINT")
    @Builder.Default
    private Boolean isPrivate = false; // 0: 공개, 1: 비공개

    @Column(name = "embedding", columnDefinition = "json")
    private String embedding;

    @Enumerated(EnumType.STRING)
    @Column(name = "analysis_status", length = 20)
    @Builder.Default
    private AnalysisStatus analysisStatus = AnalysisStatus.PENDING;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * 판매 정보 목록 (SalesInfo 엔티티와 OneToMany 관계)
     */
    @OneToMany(mappedBy = "clothes", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<SalesInfo> salesInfos = new ArrayList<>();

    /**
     * 옷 스타일 목록 (ClothesStyle 엔티티와 OneToMany 관계)
     */
    @OneToMany(mappedBy = "clothes", fetch = FetchType.LAZY)
    @Builder.Default
    private List<ClothesStyle> clothesStyles = new ArrayList<>();

    /**
     * 의류 정보를 업데이트합니다.
     * null이 아닌 값에 대해서만 업데이트를 수행합니다.
     *
     * @param productName   제품명
     * @param category      카테고리
     * @param size          사이즈
     * @param purchasePrice 구매 가격
     * @param purchasedAt   구매 일자
     */
    public void updateInfo(
            String productName,
            Category category,
            String size,
            Integer purchasePrice,
            LocalDateTime purchasedAt) {
        if (productName != null)
            this.productName = productName;
        if (category != null)
            this.category = category;
        if (size != null)
            this.size = size;
        if (purchasePrice != null)
            this.purchasePrice = purchasePrice;
        if (purchasedAt != null)
            this.purchasedAt = purchasedAt;
    }

    /**
     * 의류 이미지 URL을 업데이트합니다.
     *
     * @param imageUrl 새 이미지 URL
     */
    public void updateImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    /**
     * 의류 공개/비공개 여부를 변경합니다.
     *
     * @param isPrivate true: 비공개, false: 공개
     */
    public void changeVisibility(boolean isPrivate) {
        this.isPrivate = isPrivate;
    }

    /**
     * AI 분석 상태를 업데이트합니다.
     *
     * @param status 새 분석 상태
     */
    public void updateAnalysisStatus(AnalysisStatus status) {
        this.analysisStatus = status;
    }

    /**
     * 임베딩 벡터를 업데이트합니다.
     *
     * @param embedding JSON 형식의 임베딩 벡터
     */
    public void updateEmbedding(String embedding) {
        this.embedding = embedding;
    }

    /**
     * 관심 매물 등록 수를 증가시킵니다.
     */
    public void increaseWishlistCount() {
        this.wishlistCount++;
    }

    /**
     * 관심 매물 등록 수를 감소시킵니다.
     * 0 미만으로 내려가지 않도록 합니다.
     */
    public void decreaseWishlistCount() {
        if (this.wishlistCount > 0) {
            this.wishlistCount--;
        }
    }

    /**
     * 소유자를 변경 (거래 완료 시 사용)
     *
     * @param newOwner 새로운 소유자
     */
    public void changeOwner(User newOwner) {
        if (newOwner == null) {
            throw new IllegalArgumentException("새 소유자는 null일 수 없습니다.");
        }
        this.owner = newOwner;
    }
}