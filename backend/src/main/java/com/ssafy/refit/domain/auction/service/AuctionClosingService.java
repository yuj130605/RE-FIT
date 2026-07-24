package com.ssafy.refit.domain.auction.service;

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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 종료 시각이 지난 경매의 DB 종료 처리를 담당한다.
 *
 * DB 작업은 하나의 트랜잭션으로 실행하고, Redis 캐시는 DB 커밋이 성공한 뒤 삭제한다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuctionClosingService {

    private final SalesInfoRepository salesInfoRepository;
    private final BidsRepository bidsRepository;
    private final TradeRepository tradeRepository;
    private final NotificationService notificationService;
    private final AuctionCacheService auctionCacheService;

    @Transactional
    public void closeExpiredAuctions() {
        List<SalesInfo> expiredAuctions = salesInfoRepository
                .findByAuctionEndAtBeforeAndIsBidding(LocalDateTime.now().plusSeconds(5), true);

        if (expiredAuctions.isEmpty()) {
            log.debug("종료할 경매가 없습니다.");
            return;
        }

        List<Integer> salesInfoIds = expiredAuctions.stream()
                .map(SalesInfo::getSalesInfoId)
                .toList();

        Map<Integer, Bid> highestBidsBySalesInfoId = bidsRepository
                .findHighestBidsBySalesInfoIds(salesInfoIds)
                .stream()
                .collect(Collectors.toMap(
                        bid -> bid.getSalesInfo().getSalesInfoId(),
                        Function.identity()));

        int tradeCreatedCount = 0;
        Set<Integer> clothesIdsToInvalidate = new LinkedHashSet<>();

        for (SalesInfo salesInfo : expiredAuctions) {
            Bid highestBid = highestBidsBySalesInfoId.get(salesInfo.getSalesInfoId());
            Clothes clothes = salesInfo.getClothes();

            if (highestBid != null && highestBid.getBidPrice() > 0) {
                createTradeAndNotifications(clothes, highestBid);
                tradeCreatedCount++;
            } else {
                notificationService.createNotification(
                        clothes.getOwner().getUserId(),
                        NotificationType.AUCTION_ENDED_SELLER,
                        "경매 종료",
                        "입찰자가 없어 경매가 종료되었습니다.",
                        clothes.getClothesId());
            }

            salesInfo.closeAuction();
            salesInfoRepository.save(salesInfo);
            bidsRepository.deleteAllBySalesInfo(salesInfo);
            clothesIdsToInvalidate.add(clothes.getClothesId());

            log.debug("경매 종료 DB 처리 완료 - salesInfoId: {}, clothesId: {}",
                    salesInfo.getSalesInfoId(), clothes.getClothesId());
        }

        registerCacheInvalidationAfterCommit(Set.copyOf(clothesIdsToInvalidate));

        log.info("경매 종료 DB 처리 완료 - 종료: {}건, 거래 생성: {}건",
                expiredAuctions.size(), tradeCreatedCount);
    }

    private void createTradeAndNotifications(Clothes clothes, Bid highestBid) {
        Trade trade = Trade.builder()
                .seller(clothes.getOwner())
                .buyer(highestBid.getBidder())
                .price(highestBid.getBidPrice())
                .status(TradeStatus.TRADING)
                .clothesId(clothes.getClothesId())
                .imageUrl(clothes.getImageUrl())
                .productName(clothes.getProductName())
                .size(clothes.getSize())
                .build();

        tradeRepository.save(trade);

        notificationService.createNotification(
                highestBid.getBidder().getUserId(),
                NotificationType.AUCTION_WON,
                "경매 낙찰",
                "낙찰된 경매가 있습니다!",
                clothes.getClothesId());

        notificationService.createNotification(
                clothes.getOwner().getUserId(),
                NotificationType.AUCTION_ENDED_SELLER,
                "경매 종료",
                String.format("상품이 %,d원에 낙찰되었습니다.", highestBid.getBidPrice()),
                clothes.getClothesId());

        log.info("경매 낙찰 거래 생성 - clothesId: {}, 낙찰가: {}, 판매자: {}, 구매자: {}",
                clothes.getClothesId(),
                highestBid.getBidPrice(),
                clothes.getOwner().getUserId(),
                highestBid.getBidder().getUserId());
    }

    private void registerCacheInvalidationAfterCommit(Set<Integer> clothesIds) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                for (Integer clothesId : clothesIds) {
                    auctionCacheService.invalidateCache(clothesId);
                    auctionCacheService.clearRanking(clothesId);
                }
                log.info("경매 종료 Redis 캐시 삭제 완료 - clothesIds: {}", clothesIds);
            }
        });
    }
}
