package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.Wishlist;
import com.ssafy.refit.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository
public interface WishlistRepository extends JpaRepository<Wishlist, Integer>, JpaSpecificationExecutor<Wishlist> {

    /**
     * 사용자와 옷으로 찜 정보 조회
     *
     * @param user    사용자
     * @param clothes 옷
     * @return 찜 정보
     */
    Optional<Wishlist> findByUserAndClothes(User user, Clothes clothes);

    /**
     * 사용자와 옷으로 찜 존재 여부 확인
     *
     * @param user    사용자
     * @param clothes 옷
     * @return 존재 여부
     */
    boolean existsByUserAndClothes(User user, Clothes clothes);

    /**
     * 사용자와 옷으로 찜 정보 삭제
     *
     * @param userId    사용자 ID
     * @param clothesId 옷 ID
     */
    @Modifying
    @Query("delete from Wishlist w where w.user.userId = :userId and w.clothes.clothesId = :clothesId")
    int deleteByUserIdAndClothesId(@Param("userId") Integer userId, @Param("clothesId") Integer clothesId);
}
