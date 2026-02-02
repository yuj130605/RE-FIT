package com.ssafy.refit.domain.purchase.controller;

import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.purchase.dto.PurchaseOfferAcceptRequest;
import com.ssafy.refit.domain.purchase.dto.PurchaseOfferCreateRequest;
import com.ssafy.refit.domain.purchase.dto.PurchaseOfferResponse;
import com.ssafy.refit.domain.purchase.service.PurchaseRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
            @Valid @RequestBody PurchaseOfferCreateRequest dto) {

        purchaseRequestService.createPurchaseRequest(clothesId, getUserId(userId), dto);
        return ResponseEntity.ok().build();
    }

    /**
     * 의류 소유자가 받은 구매 요청 목록 조회
     *
     * @param clothesId 의류 ID
     * @param userId    인증된 사용자 ID (의류 소유자)
     * @param page      페이지 번호 (1부터 시작)
     * @param size      페이지 크기
     * @return 구매 요청 목록 (페이징)
     */
    @GetMapping("/{clothesId}")
    public ResponseEntity<PageResponse<PurchaseOfferResponse>> getReceivedRequestsByClothes(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {

        log.debug("구매 요청 목록 조회: clothesId={}, userId={}, page={}, size={}", clothesId, userId, page, size);
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(Sort.Direction.DESC, "requestId"));

        return ResponseEntity
                .ok(purchaseRequestService.getReceivedRequestsByClothes(clothesId, getUserId(userId), pageable));
    }

    /**
     * 사용자가 받은 모든 구매 요청 목록 조회
     *
     * @param userId 인증된 사용자 ID
     * @param page   페이지 번호 (1부터 시작)
     * @param size   페이지 크기
     * @return 구매 요청 목록 (페이징)
     */
    @GetMapping("/received")
    public ResponseEntity<PageResponse<PurchaseOfferResponse>> getReceivedRequestsByUser(
            @AuthenticationPrincipal String userId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {

        log.debug("받은 모든 구매 요청 목록 조회: userId={}, page={}, size={}", userId, page, size);
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(Sort.Direction.DESC, "requestId"));

        return ResponseEntity.ok(purchaseRequestService.getReceivedRequestsByUser(getUserId(userId), pageable));
    }

    /**
     * 사용자가 보낸 모든 구매 요청 목록 조회
     *
     * @param userId 인증된 사용자 ID
     * @param page   페이지 번호 (1부터 시작)
     * @param size   페이지 크기
     * @return 구매 요청 목록 (페이징)
     */
    @GetMapping("/sent")
    public ResponseEntity<PageResponse<PurchaseOfferResponse>> getSentRequests(
            @AuthenticationPrincipal String userId,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {

        log.debug("보낸 모든 구매 요청 목록 조회: userId={}, page={}, size={}", userId, page, size);
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by(Sort.Direction.DESC, "requestId"));

        return ResponseEntity.ok(purchaseRequestService.getSentRequests(getUserId(userId), pageable));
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
            @Valid @RequestBody PurchaseOfferAcceptRequest dto) {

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
