package com.ssafy.refit.domain.auction.repository;

import com.ssafy.refit.domain.auction.entity.Bid;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BidsRepository extends JpaRepository<Bid, Long> {

    /**
     * 특정 판매 정보의 모든 입찰을 생성 일시 내림차순으로 조회합니다.
     *
     * @param salesInfo 판매 정보
     * @return 입찰 목록
     */
    java.util.List<Bid> findAllBySalesInfoOrderByCreatedAtDesc(
            com.ssafy.refit.domain.clothes.entity.SalesInfo salesInfo);
}
