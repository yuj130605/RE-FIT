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
}