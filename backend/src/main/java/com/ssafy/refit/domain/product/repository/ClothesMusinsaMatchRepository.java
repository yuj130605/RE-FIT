package com.ssafy.refit.domain.product.repository;

import com.ssafy.refit.domain.product.entity.ClothesMusinsaMatch;
import com.ssafy.refit.domain.product.entity.ClothesMusinsaMatchId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

// - ClothesMusinsaMatchRepository
// ClothesMusinsaMatch 엔티티를 위한 JPA 리포지토리 인터페이스
public interface ClothesMusinsaMatchRepository extends JpaRepository<ClothesMusinsaMatch, ClothesMusinsaMatchId> {

    @Query("""
            SELECT c
            FROM ClothesMusinsaMatch c
            JOIN FETCH c.product
            WHERE c.clothes.clothesId = :clothesId
            ORDER BY c.rank ASC
            """)
    List<ClothesMusinsaMatch> findByClothesId(@Param("clothesId") Integer clothesId);

    /**
     * 공개된 모든 옷의 무신사 매칭 정보 조회
     * Outfit Discovery용 - 상의+하의 완성 가능한 코디 추천
     */
    @Query("""
            SELECT cmm
            FROM ClothesMusinsaMatch cmm
            JOIN FETCH cmm.clothes c
            JOIN FETCH cmm.product p
            LEFT JOIN FETCH p.category cat
            LEFT JOIN FETCH cat.parent
            WHERE c.isPrivate = false
            ORDER BY cmm.rank ASC
            """)
    List<ClothesMusinsaMatch> findAllPublicMatches();
}