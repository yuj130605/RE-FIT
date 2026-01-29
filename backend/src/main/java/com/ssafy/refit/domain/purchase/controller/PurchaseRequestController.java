package com.ssafy.refit.domain.purchase.controller;

import com.ssafy.refit.domain.purchase.dto.PurchaseRequestAcceptDto;
import com.ssafy.refit.domain.purchase.dto.PurchaseRequestCreateDto;
import com.ssafy.refit.domain.purchase.dto.ReceivedPurchaseRequestsDto;
import com.ssafy.refit.domain.purchase.service.PurchaseRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * 구매 요청 관련 API 컨트롤러
 */
@Slf4j
@RestController
@RequestMapping("/api/purchase-requests")
@RequiredArgsConstructor
public class PurchaseRequestController {

    private final PurchaseRequestService purchaseRequestService;

    /**
     * 구매 요청 생성
     *
     * @param clothesId 의류 ID
     * @param userId    인증된 사용자 ID
     * @param dto       구매 요청 생성 DTO
     * @return 성공 시 200 OK
     */
    @PostMapping("/{clothesId}")
    public ResponseEntity<Void> createPurchaseRequest(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody PurchaseRequestCreateDto dto) {

        purchaseRequestService.createPurchaseRequest(clothesId, getUserId(userId), dto);
        return ResponseEntity.ok().build();
    }

    /**
     * 의류 소유자가 받은 구매 요청 목록 조회
     *
     * @param clothesId 의류 ID
     * @param userId    인증된 사용자 ID (의류 소유자)
     * @return 구매 요청 목록
     */
    @GetMapping("/{clothesId}")
    public ResponseEntity<ReceivedPurchaseRequestsDto> getReceivedRequests(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId) {

        log.info("구매 요청 목록 조회: clothesId={}, userId={}", clothesId, userId);
        ReceivedPurchaseRequestsDto response = purchaseRequestService
                .getReceivedRequests(clothesId, getUserId(userId));

        return ResponseEntity.ok(response);
    }

    /**
     * 구매 요청 수락 (경매 시작)
     *
     * @param requestId 구매 요청 ID
     * @param userId    인증된 사용자 ID (의류 소유자)
     * @param dto       구매 요청 수락 DTO (경매 종료 시각 포함)
     * @return 성공 시 200 OK
     */
    @PostMapping("/{requestId}/accept/auction")
    public ResponseEntity<Void> acceptPurchaseRequestAsAuction(
            @PathVariable Long requestId,
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody PurchaseRequestAcceptDto dto) {

        purchaseRequestService.acceptPurchaseRequestAsAuction(requestId, getUserId(userId), dto);
        return ResponseEntity.ok().build();
    }

    /**
     * 구매 요청 수락 (즉시 거래)
     *
     * @param requestId 구매 요청 ID
     * @param userId    인증된 사용자 ID (의류 소유자)
     * @return 성공 시 200 OK
     */
    @PostMapping("/{requestId}/accept/fixed")
    public ResponseEntity<Void> acceptPurchaseRequestAsFixed(
            @PathVariable Long requestId,
            @AuthenticationPrincipal String userId) {

        purchaseRequestService.acceptPurchaseRequestAsFixed(requestId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * 구매 요청 삭제 (거절 또는 취소)
     * 의류 소유자 또는 요청자가 삭제 가능
     *
     * @param requestId 구매 요청 ID
     * @param userId    인증된 사용자 ID
     * @return 성공 시 200 OK
     */
    @DeleteMapping("/{requestId}")
    public ResponseEntity<Void> deletePurchaseRequest(
            @PathVariable Long requestId,
            @AuthenticationPrincipal String userId) {

        purchaseRequestService.deletePurchaseRequest(requestId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * userId를 Integer로 변환하는 헬퍼 메서드
     */
    private Integer getUserId(String userId) {
        if (userId == null || "anonymousUser".equals(userId)) {
            throw new IllegalArgumentException("사용자 정보를 찾을 수 없습니다.");
        }
        return Integer.parseInt(userId);
    }
}
