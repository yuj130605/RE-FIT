package com.ssafy.refit.domain.clothes.controller;

import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.clothes.dto.WishlistItemResponse;
import com.ssafy.refit.domain.clothes.dto.WishlistResponse;
import com.ssafy.refit.domain.clothes.service.WishlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * 관심 매물(Wishlist) 관련 API 요청을 처리하는 컨트롤러 클래스입니다.
 */
@RestController
@RequestMapping("/api/wishlists")
@RequiredArgsConstructor
public class WishlistController {

    private final WishlistService wishlistService;

    /**
     * 관심 매물 등록
     *
     * @param clothesId 옷 ID
     * @param userId    인증된 사용자 ID
     * @return 등록 결과 응답
     */
    @PostMapping("/{clothesId}")
    public ResponseEntity<WishlistResponse> addWishlist(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId) {
        WishlistResponse response = wishlistService.addWishlist(getUserId(userId), clothesId);
        return ResponseEntity.ok(response);
    }

    /**
     * 관심 매물 취소
     *
     * @param clothesId 옷 ID
     * @param userId    인증된 사용자 ID
     * @return 취소 결과 응답
     */
    @DeleteMapping("/{clothesId}")
    public ResponseEntity<WishlistResponse> removeWishlist(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId) {
        WishlistResponse response = wishlistService.removeWishlist(getUserId(userId), clothesId);
        return ResponseEntity.ok(response);
    }

    /**
     * 관심 매물 목록 조회
     *
     * @param type   필터 타입 (HAT, TOP, BOTTOM, SHOES)
     * @param page   페이지 번호 (1부터 시작)
     * @param size  페이지 크기
     * @param userId 인증된 사용자 ID
     * @return 관심 매물 목록 응답 (PageResponse)
     */
    @GetMapping
    public ResponseEntity<PageResponse<WishlistItemResponse>> getWishlist(
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal String userId) {
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by("wishlistId").descending());
        return ResponseEntity.ok(wishlistService.getWishlist(getUserId(userId), type, pageable));
    }

    private Integer getUserId(String userId) {
        if (userId == null || "anonymousUser".equals(userId)) {
            throw new IllegalArgumentException("로그인이 필요한 기능입니다.");
        }
        return Integer.parseInt(userId);
    }
}
