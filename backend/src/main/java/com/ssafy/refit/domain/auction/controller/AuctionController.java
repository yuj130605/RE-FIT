package com.ssafy.refit.domain.auction.controller;

import com.ssafy.refit.domain.auction.dto.BidDto;
import com.ssafy.refit.domain.auction.dto.BidRequestDto;
import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.auction.service.AuctionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort.Direction;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * 경매 관련 API 컨트롤러
 */
@RestController
@RequestMapping("/api/auctions")
@RequiredArgsConstructor
public class AuctionController {

    private final AuctionService auctionService;

    /**
     * 입찰하기
     *
     * @param clothesId 의류 ID
     * @param userId    인증된 사용자 ID
     * @param dto       입찰 요청 DTO
     * @return 성공 시 200 OK
     */
    @PostMapping("/{clothesId}/bid")
    public ResponseEntity<Void> placeBid(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody BidRequestDto dto) {
        auctionService.placeBid(clothesId, getUserId(userId), dto);
        return ResponseEntity.ok().build();
    }

    /**
     * 입찰 상세 정보 조회 (히스토리)
     * 의류 소유자만 조회 가능
     *
     * @param clothesId 의류 ID
     * @param userId    인증된 사용자 ID
     * @param pageable  페이징 정보 (기본: created_at 내림차순, size 10)
     * @return 입찰 내역 페이지
     */
    @GetMapping("/{clothesId}/bid")
    public ResponseEntity<PageResponse<BidDto>> getBidHistory(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId,
            @PageableDefault(size = 10, sort = "createdAt", direction = Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(auctionService.getBidHistory(clothesId, getUserId(userId), pageable));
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
