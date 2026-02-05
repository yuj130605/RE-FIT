package com.ssafy.refit.domain.trade.service;

import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.clothes.repository.WishlistRepository;
import com.ssafy.refit.domain.notification.entity.NotificationType;
import com.ssafy.refit.domain.notification.service.NotificationService;
import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import com.ssafy.refit.domain.trade.repository.TradeRepository;
import com.ssafy.refit.domain.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TradeService {

    private final TradeRepository tradeRepository;
    private final ClothesRepository clothesRepository;
    private final NotificationService notificationService;
    private final WishlistRepository wishlistRepository;

    // 판매자 거래 확정
    @Transactional
    public void confirmBySeller(Long tradeId, Integer userId) {
        Trade trade = tradeRepository.findById(tradeId)
                .orElseThrow(() -> new ResourceNotFoundException("거래 정보를 찾을 수 없습니다."));

        if (!trade.getSeller().getUserId().equals(userId)) {
            throw new ForbiddenException("판매자만 확정할 수 있습니다.");
        }

        if (trade.getStatus() != TradeStatus.TRADING) {
            throw new IllegalStateException("진행 중인 거래만 확정할 수 있습니다.");
        }

        if (Boolean.TRUE.equals(trade.getSellerConfirm())) {
            throw new IllegalStateException("이미 판매 확정을 완료했습니다.");
        }

        trade.confirmSeller();
        
        // 구매자에게 판매자 확정 알림
        notificationService.createNotification(
                trade.getBuyer().getUserId(),
                NotificationType.TRADE_SELLER_CONFIRMED,
                "판매자 거래 확정",
                "판매자가 거래를 확정했습니다.",
                trade.getClothesId());

        // 양쪽 모두 확인 시 거래 완료 및 소유권 이전
        if (trade.isCompleted()) {
            completeTrade(trade);
        }
    }

    // 구매자 거래 확정
    @Transactional
    public void confirmByBuyer(Long tradeId, Integer userId) {
        Trade trade = tradeRepository.findById(tradeId)
                .orElseThrow(() -> new ResourceNotFoundException("거래 정보를 찾을 수 없습니다."));

        if (!trade.getBuyer().getUserId().equals(userId)) {
            throw new ForbiddenException("구매자만 확정할 수 있습니다.");
        }

        if (trade.getStatus() != TradeStatus.TRADING) {
            throw new IllegalStateException("진행 중인 거래만 확정할 수 있습니다.");
        }

        if (Boolean.TRUE.equals(trade.getBuyerConfirm())) {
            throw new IllegalStateException("이미 구매 확정을 완료했습니다.");
        }

        trade.confirmBuyer();

        // 판매자에게 구매자 확정 알림
        notificationService.createNotification(
                trade.getSeller().getUserId(),
                NotificationType.TRADE_BUYER_CONFIRMED,
                "구매자 거래 확정",
                "구매자가 거래를 확정했습니다.",
                trade.getClothesId());

        // 양쪽 모두 확인 시 거래 완료 및 소유권 이전
        if (trade.isCompleted()) {
            completeTrade(trade);
        }
    }

    // 거래 취소
    @Transactional
    public void cancelTrade(Long tradeId, Integer userId) {
        Trade trade = tradeRepository.findById(tradeId)
                .orElseThrow(() -> new ResourceNotFoundException("거래 정보를 찾을 수 없습니다."));

        boolean isSeller = trade.getSeller().getUserId().equals(userId);
        boolean isBuyer = trade.getBuyer().getUserId().equals(userId);

        if (!isSeller && !isBuyer) {
            throw new ForbiddenException("거래 당사자만 취소할 수 있습니다.");
        }

        if (trade.getStatus() != TradeStatus.TRADING) {
            throw new IllegalStateException("이미 완료되거나 취소된 거래입니다.");
        }

        // 판매자가 확정했으면 판매자는 취소 불가
        if (isSeller && Boolean.TRUE.equals(trade.getSellerConfirm())) {
            throw new IllegalStateException("판매 확정 후에는 판매자는 거래를 취소할 수 없습니다.");
        }

        // 구매자가 확정했으면 구매자는 취소 불가
        if (isBuyer && Boolean.TRUE.equals(trade.getBuyerConfirm())) {
            throw new IllegalStateException("구매 확정 후에는 구매자는 거래를 취소할 수 없습니다.");
        }

        trade.cancelTrade();

        // 상대방에게 거래 취소 알림
        Integer targetUserId = isSeller ? trade.getBuyer().getUserId() : trade.getSeller().getUserId();
        String cancellerName = isSeller ? trade.getSeller().getNickname() : trade.getBuyer().getNickname();

        notificationService.createNotification(
                targetUserId,
                NotificationType.TRADE_CANCELLED,
                "거래가 취소되었습니다",
                String.format("%s님이 거래를 취소했습니다.", cancellerName),
                trade.getClothesId()
        );

        log.debug("거래 취소 완료 - tradeId: {}, clothesId: {}, 판매자: {} → 구매자: {}",
                trade.getTradeId(),
                trade.getClothesId(),
                trade.getSeller().getUserId(),
                trade.getBuyer().getUserId());
    }

    /**
     * 거래 완료 처리 및 소유권 이전
     * 양쪽 모두 확인했을 때 자동 호출
     */
    private void completeTrade(Trade trade) {
        // 거래 완료 상태로 변경
        trade.complete();
        
        // 의류 조회
        if (trade.getClothesId() == null) {
            log.warn("거래에 clothesId가 없음 - tradeId: {}", trade.getTradeId());
            return;
        }
        
        Clothes clothes = clothesRepository.findById(trade.getClothesId())
                .orElse(null);
        
        if (clothes != null) {
            User oldOwner = clothes.getOwner();
            User newOwner = trade.getBuyer();

            // 1. 구매자의 관심상품에서 해당 의류 삭제 (반환값: 삭제된 수)
            int deletedCount = wishlistRepository.deleteByUserIdAndClothesId(newOwner.getUserId(),
                    clothes.getClothesId());

            // 2. 소유권 이전
            clothes.changeOwner(newOwner);

            // 3. 찜 개수 감소
            if (deletedCount > 0) {
                clothes.decreaseWishlistCount();
            }

            // 4. 저장 (소유권 변경 + 찜 개수 변경)
            clothesRepository.save(clothes);
            
            // 로깅
            log.info("거래 완료 및 소유권 이전 - tradeId: {}, clothesId: {}, 이전 소유자: {} → 새 소유자: {}",
                    trade.getTradeId(),
                    clothes.getClothesId(),
                    oldOwner.getUserId(),
                    newOwner.getUserId());
            
            // 양쪽 모두에게 거래 완료 알림
            notificationService.createNotification(
                    oldOwner.getUserId(),
                    NotificationType.TRADE_COMPLETED,
                    "거래 완료",
                    "완료된 거래가 있습니다.",
                    clothes.getClothesId()
            );
            
            notificationService.createNotification(
                    newOwner.getUserId(),
                    NotificationType.TRADE_COMPLETED,
                    "거래 완료",
                    "완료된 거래가 있습니다.",
                    clothes.getClothesId()
            );
        } else {
            log.warn("거래 완료되었으나 의류를 찾을 수 없음 - tradeId: {}, clothesId: {}",
                    trade.getTradeId(),
                    trade.getClothesId());
        }
    }
}
