package com.ssafy.refit.domain.auction.controller;

import com.ssafy.refit.domain.auction.dto.BidDto;
import com.ssafy.refit.domain.auction.dto.BidRequestDto;
import com.ssafy.refit.domain.auction.service.AuctionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 경매 관련 API 컨트롤러
 */
@RestController
@RequestMapping("/api/auction")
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
     * @return 입찰 내역 리스트
     */
    @GetMapping("/{clothesId}/bid")
    public ResponseEntity<List<BidDto>> getBidHistory(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId) {
        return ResponseEntity.ok(auctionService.getBidHistory(clothesId, getUserId(userId)));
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
