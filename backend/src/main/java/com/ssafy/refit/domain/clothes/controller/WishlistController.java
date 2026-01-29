package com.ssafy.refit.domain.clothes.controller;

import com.ssafy.refit.domain.clothes.dto.WishlistResponse;
import com.ssafy.refit.domain.clothes.service.WishlistService;
import lombok.RequiredArgsConstructor;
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

    private Integer getUserId(String userId) {
        if (userId == null || "anonymousUser".equals(userId)) {
            throw new IllegalArgumentException("로그인이 필요한 기능입니다.");
        }
        return Integer.parseInt(userId);
    }
}
