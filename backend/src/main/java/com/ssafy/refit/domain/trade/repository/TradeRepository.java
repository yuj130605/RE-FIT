package com.ssafy.refit.domain.trade.repository;

import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface TradeRepository extends JpaRepository<Trade, Long> {
    // 구매 내역 조회 (전체 / 상태 필터링)
    @Query("SELECT t FROM Trade t WHERE t.buyer.userId = :buyerId ORDER BY t.createdAt DESC")
    Page<Trade> findByBuyerIdOrderByCreatedAtDesc(@Param("buyerId") Integer buyerId, Pageable pageable);
    
    @Query("SELECT t FROM Trade t WHERE t.buyer.userId = :buyerId AND t.status = :status ORDER BY t.createdAt DESC")
    Page<Trade> findByBuyerIdAndStatusOrderByCreatedAtDesc(@Param("buyerId") Integer buyerId, @Param("status") TradeStatus status, Pageable pageable);

    // 판매 내역 조회 (전체 / 상태 필터링)
    @Query("SELECT t FROM Trade t WHERE t.seller.userId = :sellerId ORDER BY t.createdAt DESC")
    Page<Trade> findBySellerIdOrderByCreatedAtDesc(@Param("sellerId") Integer sellerId, Pageable pageable);
    
    @Query("SELECT t FROM Trade t WHERE t.seller.userId = :sellerId AND t.status = :status ORDER BY t.createdAt DESC")
    Page<Trade> findBySellerIdAndStatusOrderByCreatedAtDesc(@Param("sellerId") Integer sellerId, @Param("status") TradeStatus status, Pageable pageable);

    // 특정 옷이 특정 상태의 거래로 존재하는지 확인
    boolean existsByClothesIdAndStatus(Integer clothesId, TradeStatus status);

    // 옷 삭제 시 해당 옷과 관련된 거래 내역 삭제
    void deleteAllByClothesId(Integer clothesId);
}
