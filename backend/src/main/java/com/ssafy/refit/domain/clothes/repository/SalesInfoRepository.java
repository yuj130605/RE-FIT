package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * 판매 정보(SalesInfo) 데이터 접근을 위한 리포지토리입니다.
 */
@Repository
public interface SalesInfoRepository extends JpaRepository<SalesInfo, Integer> {
    /**
     * 특정 의류 ID에 해당하는 판매 정보를 조회합니다.
     *
     * @param clothesId 의류 ID
     * @return 판매 정보 (Optional)
     */
    Optional<SalesInfo> findByClothes_ClothesId(Integer clothesId);

    /**
     * 의류 ID 목록에 해당하는 판매 정보들을 일괄 조회합니다. (Performance Optimization) 
     * => [BE -> FE에 들어가는 response를 구성하는데 사용]
     *
     * @param clothesIds 의류 ID 리스트
     * @return 판매 정보 리스트
     */
    List<SalesInfo> findByClothes_ClothesIdIn(List<Integer> clothesIds);
}
