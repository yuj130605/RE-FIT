package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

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
     * 입찰과 종료 트랜잭션에서 같은 판매 정보 행을 배타적으로 갱신한다.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT si FROM SalesInfo si
        JOIN FETCH si.clothes c
        JOIN FETCH c.owner
        WHERE c.clothesId = :clothesId
        """)
    Optional<SalesInfo> findByClothesIdForUpdate(@Param("clothesId") Integer clothesId);

    /**
     * 의류 ID 목록에 해당하는 판매 정보들을 일괄 조회합니다. (Performance Optimization) 
     * => [BE -> FE에 들어가는 response를 구성하는데 사용]
     *
     * @param clothesIds 의류 ID 리스트
     * @return 판매 정보 리스트
     */
    List<SalesInfo> findByClothes_ClothesIdIn(List<Integer> clothesIds);

    /**
     * 종료 시각이 지난 진행 중인 경매 조회 (스케줄러용)
     * @param endTime   종료 시각 기준
     * @param isBidding 경매 진행 여부
     * @return 종료된 경매 목록
     */
    @Query("""
        SELECT si FROM SalesInfo si
        JOIN FETCH si.clothes c
        JOIN FETCH c.owner
        WHERE si.auctionEndAt < :endTime
          AND si.isBidding = :isBidding
        """)
    List<SalesInfo> findByAuctionEndAtBeforeAndIsBidding(
            @Param("endTime") LocalDateTime endTime,
            @Param("isBidding") Boolean isBidding);
}
