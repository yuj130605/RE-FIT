package com.ssafy.refit.domain.auction.service;

import com.ssafy.refit.common.exception.ResourceNotFoundException;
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

/**
 * 경매 단위 락이 획득된 뒤 한 경매의 종료 DB 작업을 하나의 트랜잭션으로 처리한다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuctionClosingTransactionService {

    private final SalesInfoRepository salesInfoRepository;
    private final BidsRepository bidsRepository;
    private final TradeRepository tradeRepository;
    private final NotificationService notificationService;
    private final AuctionCacheService auctionCacheService;

    @Transactional
    public void closeOne(Integer clothesId) {
        SalesInfo salesInfo = salesInfoRepository.findByClothesIdForUpdate(clothesId)
                .orElseThrow(() -> new ResourceNotFoundException("판매 정보를 찾을 수 없습니다."));

        // 종료 대상 목록을 조회한 뒤 락을 기다리는 동안 상태가 바뀔 수 있으므로 다시 확인한다.
        LocalDateTime auctionEndAt = salesInfo.getAuctionEndAt();
        if (!Boolean.TRUE.equals(salesInfo.getIsBidding())
                || auctionEndAt == null
                || auctionEndAt.isAfter(LocalDateTime.now())) {
            log.debug("경매 종료 조건 불충족 - clothesId={}, isBidding={}, auctionEndAt={}",
                    clothesId, salesInfo.getIsBidding(), auctionEndAt);
            return;
        }

        Bid highestBid = bidsRepository
                .findTopBySalesInfoOrderByBidPriceDescBidIdAsc(salesInfo)
                .orElse(null);
        Clothes clothes = salesInfo.getClothes();

        if (highestBid != null && highestBid.getBidPrice() > 0) {
            createTradeAndNotifications(clothes, highestBid);
        } else {
            notificationService.createNotification(
                    clothes.getOwner().getUserId(),
                    NotificationType.AUCTION_ENDED_SELLER,
                    "경매 종료",
                    "입찰자가 없어 경매가 종료되었습니다.",
                    clothesId);
        }

        salesInfo.closeAuction();
        bidsRepository.deleteAllBySalesInfo(salesInfo);
        registerCacheInvalidationAfterCommit(clothesId);

        log.info("경매 종료 DB 처리 완료 - salesInfoId: {}, clothesId: {}, 낙찰가: {}",
                salesInfo.getSalesInfoId(), clothesId,
                highestBid == null ? null : highestBid.getBidPrice());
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
    }

    private void registerCacheInvalidationAfterCommit(Integer clothesId) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                clearCacheSafely(clothesId);
            }
        });
    }

    private void clearCacheSafely(Integer clothesId) {
        try {
            auctionCacheService.invalidateCache(clothesId);
        } catch (RuntimeException e) {
            log.error("경매 종료 후 현재가 캐시 삭제 실패 - clothesId={}", clothesId, e);
        }

        try {
            auctionCacheService.clearRanking(clothesId);
        } catch (RuntimeException e) {
            log.error("경매 종료 후 랭킹 캐시 삭제 실패 - clothesId={}", clothesId, e);
        }
    }
}
