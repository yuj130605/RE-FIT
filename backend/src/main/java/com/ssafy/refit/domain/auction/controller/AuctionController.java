package com.ssafy.refit.domain.auction.controller;

import com.ssafy.refit.domain.auction.dto.AuctionAcceptDto;
import com.ssafy.refit.domain.auction.dto.BidDto;
import com.ssafy.refit.domain.auction.dto.BidRequestDto;
import com.ssafy.refit.domain.auction.dto.PurchaseRequestDto;
import com.ssafy.refit.domain.auction.service.AuctionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auction")
@RequiredArgsConstructor
public class AuctionController {

    private final AuctionService auctionService;

    // 구매 요청
    @PostMapping("/{clothesId}/purchase-request")
    public ResponseEntity<Void> createPurchaseRequest(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody PurchaseRequestDto dto) {
        auctionService.createPurchaseRequest(clothesId, getUserId(userId), dto);
        return ResponseEntity.ok().build();
    }

    // 구매 요청 수락
    @PostMapping("/purchase-request/{requestId}/accept")
    public ResponseEntity<Void> acceptPurchaseRequest(
            @PathVariable Integer requestId,
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody AuctionAcceptDto dto) {
        auctionService.acceptPurchaseRequest(requestId, getUserId(userId), dto);
        return ResponseEntity.ok().build();
    }

    // 구매 요청 거절
    @DeleteMapping("/purchase-request/{requestId}/reject")
    public ResponseEntity<Void> rejectPurchaseRequest(
            @PathVariable Integer requestId,
            @AuthenticationPrincipal String userId) {
        auctionService.rejectPurchaseRequest(requestId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    // 입찰하기
    @PostMapping("/{clothesId}/bid")
    public ResponseEntity<Void> placeBid(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody BidRequestDto dto) {
        auctionService.placeBid(clothesId, getUserId(userId), dto);
        return ResponseEntity.ok().build();
    }

    // 입찰 상세 정보 표시 (히스토리)
    @GetMapping("/{clothesId}/bid")
    public ResponseEntity<List<BidDto>> getBidHistory(@PathVariable Integer clothesId) {
        return ResponseEntity.ok(auctionService.getBidHistory(clothesId));
    }

    private Integer getUserId(String userId) {
        if (userId == null || "anonymousUser".equals(userId)) {
            throw new IllegalArgumentException("사용자 정보를 찾을 수 없습니다.");
        }
        return Integer.parseInt(userId);
    }
}