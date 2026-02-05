package com.ssafy.refit.domain.auction.scheduler;

import com.ssafy.refit.domain.auction.entity.Bid;
import com.ssafy.refit.domain.auction.repository.BidsRepository;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import com.ssafy.refit.domain.notification.entity.NotificationType;
import com.ssafy.refit.domain.notification.service.NotificationService;
import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import com.ssafy.refit.domain.trade.repository.TradeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.redisson.api.RLock;
import org.redisson.api.RedissonClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * 경매 자동 종료 스케줄러
 * 매 분마다 실행되어 종료된 경매를 처리하고 거래를 생성합니다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuctionSchedulerService {

    private final SalesInfoRepository salesInfoRepository;
    private final BidsRepository bidsRepository;
    private final TradeRepository tradeRepository;
    private final RedissonClient redissonClient;
    private final NotificationService notificationService;

    /**
     * 경매 종료 및 거래 생성 스케줄러
     * 매 분마다 실행하여 정확한 시각에 경매 종료
     * 
     * Cron: "초 분 시 일 월 요일"
     * "0 * * * * *" = 매 분 0초
     */
    @Scheduled(cron = "0 * * * * *")
    public void closeExpiredAuctions() {
        RLock lock = redissonClient.getLock("auction:scheduler:close");

        try {
            // 분산 환경에서 중복 실행 방지
            // tryLock(대기시간, 락 유지시간, 시간단위)
            boolean acquired = lock.tryLock(5, 50, TimeUnit.SECONDS);

            if (!acquired) {
                log.debug("다른 인스턴스에서 이미 경매 종료 작업을 실행 중입니다.");
                return;
            }

            log.info("경매 종료 스케줄러 시작");
            closeAuctionsAndCreateTrades();

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("경매 종료 스케줄러 중단됨", e);
        } finally {
            if (lock.isHeldByCurrentThread()) {
                lock.unlock();
            }
        }
    }

    /**
     * 종료된 경매 처리 및 거래 생성
     * Batch Query를 사용하여 N+1 문제 해결 (성능 최적화)
     */
    @Transactional
    protected void closeAuctionsAndCreateTrades() {
        // 종료 시각이 지난 진행 중인 경매 조회
        List<SalesInfo> expiredAuctions = salesInfoRepository
                .findByAuctionEndAtBeforeAndIsBidding(LocalDateTime.now().plusSeconds(5), true);

        if (expiredAuctions.isEmpty()) {
            log.debug("종료할 경매가 없습니다.");
            return;
        }

        // 모든 경매의 최고 입찰자를 한 번에 조회 (Batch Query)
        List<Integer> salesInfoIds = expiredAuctions.stream()
                .map(SalesInfo::getSalesInfoId)
                .toList();

        java.util.Map<Integer, Bid> highestBidsMap = bidsRepository
                .findHighestBidsBySalesInfoIds(salesInfoIds)
                .stream()
                .collect(Collectors.toMap(
                        bid -> bid.getSalesInfo().getSalesInfoId(),
                        bid -> bid
                ));

        int closedCount = 0;
        int tradeCreatedCount = 0;

        // 거래 생성
        for (SalesInfo salesInfo : expiredAuctions) {
            try {
                Bid highestBid = highestBidsMap.get(salesInfo.getSalesInfoId());

                // 입찰이 있으면 거래 생성
                if (highestBid != null && highestBid.getBidPrice() > 0) {
                    Clothes clothes = salesInfo.getClothes();

                    Trade trade = Trade.builder()
                            .seller(clothes.getOwner())
                            .buyer(highestBid.getBidder())
                            .price(highestBid.getBidPrice())
                            .status(TradeStatus.TRADING)
                            .clothesId(clothes.getClothesId())  // clothesId 추가
                            .imageUrl(clothes.getImageUrl())
                            .productName(clothes.getProductName())
                            .size(clothes.getSize())
                            .build();

                    tradeRepository.save(trade);
                    tradeCreatedCount++;

                    // 낙찰자에게 알림 전송
                    notificationService.createNotification(
                            highestBid.getBidder().getUserId(),
                            NotificationType.AUCTION_WON,
                            "경매 낙찰",
                            "낙찰된 경매가 있습니다!",
                            clothes.getClothesId()
                    );

                    // 판매자에게 낙찰 알림
                    notificationService.createNotification(
                            clothes.getOwner().getUserId(),
                            NotificationType.AUCTION_ENDED_SELLER,
                            "경매 종료",
                            String.format("상품이 %,d원에 낙찰되었습니다.", highestBid.getBidPrice()),
                            clothes.getClothesId()
                    );

                    log.info("경매 낙찰 거래 생성 - clothesId: {}, 낙찰가: {}, 판매자: {}, 구매자: {}",
                            clothes.getClothesId(),
                            highestBid.getBidPrice(),
                            clothes.getOwner().getUserId(),
                            highestBid.getBidder().getUserId());
                } else {
                    // 입찰이 없었을 때 판매자에게 유찰 알림
                    Clothes clothes = salesInfo.getClothes();
                    notificationService.createNotification(
                            clothes.getOwner().getUserId(),
                            NotificationType.AUCTION_ENDED_SELLER,
                            "경매 종료",
                            "입찰자가 없어 경매가 종료되었습니다.",
                            clothes.getClothesId()
                    );
                }

                // 경매 종료 및 입찰 정보 초기화
                salesInfo.closeAuction();
                salesInfoRepository.save(salesInfo);
                closedCount++;

                // 입찰 내역 삭제 (경매 종료 후 불필요)
                bidsRepository.deleteAllBySalesInfo(salesInfo);
                log.debug("입찰 내역 삭제 완료 - salesInfoId: {}", salesInfo.getSalesInfoId());

            } catch (Exception e) {
                log.error("경매 종료 중 오류 발생 - salesInfoId: {}",
                        salesInfo.getSalesInfoId(), e);
            }
        }

        log.info("경매 종료 완료 - 종료: {}건, 거래 생성: {}건", closedCount, tradeCreatedCount);
    }
}
