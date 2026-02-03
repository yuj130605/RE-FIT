package com.ssafy.refit.domain.auction.repository;

import com.ssafy.refit.domain.auction.entity.Bid;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
public interface BidsRepository extends JpaRepository<Bid, Long> {

    /**
     * 특정 판매 정보의 모든 입찰을 생성 일시 내림차순으로 조회합니다.
     *
     * @param salesInfo 판매 정보
     * @return 입찰 목록
     */
    List<Bid> findAllBySalesInfoOrderByCreatedAtDesc(
            SalesInfo salesInfo);

    /**
     * 특정 판매 정보의 입찰을 페이징하여 조회합니다.
     *
     * @param salesInfo 판매 정보
     * @param pageable  페이징 정보
     * @return 입찰 페이지
     */
    Page<Bid> findAllBySalesInfo(
            SalesInfo salesInfo,
            Pageable pageable);

    /**
     * 최고 입찰 조회 (가격 높은 순, 같은 가격이면 먼저 입찰한 순)
     * 경매 낙찰자 결정에 사용
     *
     * @param salesInfo 판매 정보
     * @return 최고 입찰 (Optional)
     */
    Optional<Bid> findTopBySalesInfoOrderByBidPriceDescBidIdAsc(SalesInfo salesInfo);

    /**
     * 여러 경매의 최고 입찰자를 한 번에 조회 (Batch Query - 성능 최적화)
     *
     * @param salesInfoIds 판매 정보 ID 목록
     * @return 최고 입찰 목록
     */
    @Query("""
        SELECT b FROM Bid b
        WHERE b.salesInfo.salesInfoId IN :salesInfoIds
          AND b.bidPrice = (
              SELECT MAX(b2.bidPrice)
              FROM Bid b2
              WHERE b2.salesInfo.salesInfoId = b.salesInfo.salesInfoId
          )
          AND b.bidId = (
              SELECT MIN(b3.bidId)
              FROM Bid b3
              WHERE b3.salesInfo.salesInfoId = b.salesInfo.salesInfoId
                AND b3.bidPrice = b.bidPrice
          )
        """)
    List<Bid> findHighestBidsBySalesInfoIds(@Param("salesInfoIds") List<Integer> salesInfoIds);

    /**
     * 입찰 인원 수 조회 (중복 제거)
     *
     * @param salesInfoId 판매 정보 ID
     * @return 입찰 인원 수
     */
    @Query("SELECT COUNT(DISTINCT b.bidder.userId) FROM Bid b WHERE b.salesInfo.salesInfoId = :salesInfoId")
    Integer countDistinctBidders(@Param("salesInfoId") Integer salesInfoId);

    /**
     * 특정 판매 정보의 모든 입찰 내역을 삭제합니다.
     * 경매 종료 시 사용됩니다.
     *
     * @param salesInfo 판매 정보
     */
    @Modifying
    @Transactional
    void deleteAllBySalesInfo(SalesInfo salesInfo);
}
