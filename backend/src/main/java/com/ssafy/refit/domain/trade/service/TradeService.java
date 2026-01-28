package com.ssafy.refit.domain.trade.service;

import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import com.ssafy.refit.domain.trade.repository.TradeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TradeService {

    private final TradeRepository tradeRepository;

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
    }
}
