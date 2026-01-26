package com.ssafy.refit.domain.clothes.entity;

import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

/**
 * 찜 목록 엔티티
 * 사용자의 옷 찜 정보
 */
@Entity
@Table(name = "wishlists", uniqueConstraints = {
    @UniqueConstraint(name = "uk_user_post", columnNames = {"user_id", "clothes_id"})
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
public class Wishlist {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "wishlist_id")
    private Integer wishlistId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", referencedColumnName = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "clothes_id", referencedColumnName = "clothes_id", nullable = false)
    private Clothes clothes;
}
