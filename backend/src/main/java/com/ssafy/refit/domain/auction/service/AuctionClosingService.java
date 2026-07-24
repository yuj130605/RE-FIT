package com.ssafy.refit.domain.auction.service;

import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 종료 대상 경매를 찾고, 각 경매의 분산 락을 획득한 뒤 단건 종료 트랜잭션을 호출한다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuctionClosingService {

    private final SalesInfoRepository salesInfoRepository;
    private final AuctionLockManager auctionLockManager;
    private final AuctionClosingTransactionService transactionService;

    public void closeExpiredAuctions() {
        LocalDateTime now = LocalDateTime.now();
        List<AuctionCloseTarget> targets = salesInfoRepository
                .findByAuctionEndAtBeforeAndIsBidding(now, true)
                .stream()
                .map(AuctionCloseTarget::from)
                .toList();

        if (targets.isEmpty()) {
            log.debug("종료할 경매가 없습니다.");
            return;
        }

        int closedCount = 0;
        for (AuctionCloseTarget target : targets) {
            auctionLockManager.executeWithLock(
                    target.clothesId(),
                    () -> transactionService.closeOne(target.clothesId()));
            closedCount++;
        }

        log.info("경매 종료 작업 완료 - 대상: {}건, 처리: {}건", targets.size(), closedCount);
    }

    private record AuctionCloseTarget(Integer clothesId) {
        private static AuctionCloseTarget from(SalesInfo salesInfo) {
            return new AuctionCloseTarget(salesInfo.getClothes().getClothesId());
        }
    }
}
