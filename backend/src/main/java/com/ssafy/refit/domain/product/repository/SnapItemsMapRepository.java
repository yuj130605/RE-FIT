package com.ssafy.refit.domain.product.repository;

import com.ssafy.refit.domain.product.entity.SnapItemsMap;
import com.ssafy.refit.domain.product.entity.SnapItemsMapId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

// - SnapItemsMapRepository
// SnapItemsMap 엔티티를 위한 JPA 리포지토리 인터페이스
public interface SnapItemsMapRepository extends JpaRepository<SnapItemsMap, SnapItemsMapId> {

    // 1. 특정 상품 ID 리스트를 포함하는 스냅 매핑 정보를 찾습니다.
    List<SnapItemsMap> findByProduct_IdIn(List<Integer> productIds);

    // 2. 스냅 ID들에 해당하는 모든 매핑 정보(스냅, 상품, 카테고리)를 한 번에 가져옵니다. (JOIN FETCH로 성능 최적화)
    @Query("""
            SELECT s
            FROM SnapItemsMap s
            JOIN FETCH s.snap
            JOIN FETCH s.product
            JOIN FETCH s.product.category
            WHERE s.snap.snapId IN :snapIds
            """)
    List<SnapItemsMap> findBySnapIds(@Param("snapIds") List<Long> snapIds);
}