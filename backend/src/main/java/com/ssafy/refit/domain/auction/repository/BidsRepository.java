package com.ssafy.refit.domain.auction.repository;

import com.ssafy.refit.domain.auction.entity.Bid;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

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
}
