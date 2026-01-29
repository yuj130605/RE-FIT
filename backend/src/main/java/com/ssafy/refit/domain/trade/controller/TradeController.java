package com.ssafy.refit.domain.trade.controller;

import com.ssafy.refit.domain.trade.service.TradeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trades")
@RequiredArgsConstructor
public class TradeController {

    private final TradeService tradeService;

    // 판매자 거래 확정
    @PostMapping("/{tradeId}/seller/confirm")
    public ResponseEntity<Void> confirmBySeller(
            @PathVariable Long tradeId,
            @AuthenticationPrincipal String userId) {
        tradeService.confirmBySeller(tradeId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    // 구매자 거래 확정
    @PostMapping("/{tradeId}/buyer/confirm")
    public ResponseEntity<Void> confirmByBuyer(
            @PathVariable Long tradeId,
            @AuthenticationPrincipal String userId) {
        tradeService.confirmByBuyer(tradeId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    // 거래 취소
    @PostMapping("/{tradeId}/cancel")
    public ResponseEntity<Void> cancelTrade(
            @PathVariable Long tradeId,
            @AuthenticationPrincipal String userId) {
        tradeService.cancelTrade(tradeId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    private Integer getUserId(String userId) {
        if (userId == null || "anonymousUser".equals(userId)) {
            throw new IllegalArgumentException("사용자 정보를 찾을 수 없습니다.");
        }
        return Integer.parseInt(userId);
    }
}
