package com.ssafy.refit.domain.trade.repository;

import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TradeRepository extends JpaRepository<Trade, Long> {
    // 구매 내역 조회 (전체 / 상태 필터링)
    Page<Trade> findByBuyer_UserIdOrderByCreatedAtDesc(Integer buyerId, Pageable pageable);
    Page<Trade> findByBuyer_UserIdAndStatusOrderByCreatedAtDesc(Integer buyerId, TradeStatus status, Pageable pageable);

    // 판매 내역 조회 (전체 / 상태 필터링)
    Page<Trade> findBySeller_UserIdOrderByCreatedAtDesc(Integer sellerId, Pageable pageable);
    Page<Trade> findBySeller_UserIdAndStatusOrderByCreatedAtDesc(Integer sellerId, TradeStatus status, Pageable pageable);

    // 특정 옷이 특정 상태의 거래로 존재하는지 확인
    boolean existsByClothesIdAndStatus(Integer clothesId, TradeStatus status);

    // 옷 삭제 시 해당 옷과 관련된 거래 내역 삭제
    void deleteAllByClothesId(Integer clothesId);
}
