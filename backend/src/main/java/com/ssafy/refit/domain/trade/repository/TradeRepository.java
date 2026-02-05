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
    // Native SQL로 buyer_id 컬럼을 직접 비교 (탈퇴 회원과의 거래도 조회 가능)
    @Query(value = "SELECT * FROM trades WHERE buyer_id = :buyerId ORDER BY created_at DESC", 
           countQuery = "SELECT COUNT(*) FROM trades WHERE buyer_id = :buyerId",
           nativeQuery = true)
    Page<Trade> findByBuyerIdOrderByCreatedAtDesc(@Param("buyerId") Integer buyerId, Pageable pageable);
    
    @Query(value = "SELECT * FROM trades WHERE buyer_id = :buyerId AND status = :status ORDER BY created_at DESC",
           countQuery = "SELECT COUNT(*) FROM trades WHERE buyer_id = :buyerId AND status = :status",
           nativeQuery = true)
    Page<Trade> findByBuyerIdAndStatusOrderByCreatedAtDesc(@Param("buyerId") Integer buyerId, @Param("status") String status, Pageable pageable);

    // 판매 내역 조회 (전체 / 상태 필터링)
    // Native SQL로 seller_id 컬럼을 직접 비교 (탈퇴 회원과의 거래도 조회 가능)
    @Query(value = "SELECT * FROM trades WHERE seller_id = :sellerId ORDER BY created_at DESC",
           countQuery = "SELECT COUNT(*) FROM trades WHERE seller_id = :sellerId",
           nativeQuery = true)
    Page<Trade> findBySellerIdOrderByCreatedAtDesc(@Param("sellerId") Integer sellerId, Pageable pageable);
    
    @Query(value = "SELECT * FROM trades WHERE seller_id = :sellerId AND status = :status ORDER BY created_at DESC",
           countQuery = "SELECT COUNT(*) FROM trades WHERE seller_id = :sellerId AND status = :status",
           nativeQuery = true)
    Page<Trade> findBySellerIdAndStatusOrderByCreatedAtDesc(@Param("sellerId") Integer sellerId, @Param("status") String status, Pageable pageable);

    // 특정 옷이 특정 상태의 거래로 존재하는지 확인
    boolean existsByClothesIdAndStatus(Integer clothesId, TradeStatus status);

    // 옷 삭제 시 해당 옷과 관련된 거래 내역 삭제
    void deleteAllByClothesId(Integer clothesId);
}
