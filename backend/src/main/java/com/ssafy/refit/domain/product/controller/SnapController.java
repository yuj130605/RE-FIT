package com.ssafy.refit.domain.product.controller;

import com.ssafy.refit.domain.product.dto.OutfitDiscoverResponseDto;
import com.ssafy.refit.domain.product.dto.SnapListResponseDto;
import com.ssafy.refit.domain.product.service.SnapService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/snaps")
@RequiredArgsConstructor
public class SnapController {

    private final SnapService snapService;

    // 유사 무신사 아이템 조회 API
    @GetMapping("/{clothesId}")
    public ResponseEntity<SnapListResponseDto> getSnaps(@PathVariable("clothesId") Integer clothesId) {
        SnapListResponseDto response = snapService.getSnapsByClothesId(clothesId);
        return ResponseEntity.ok(response);
    }

    /**
     * 코디 발견 API
     * 공개 유저 상품으로 완성 가능한 스냅 코디 목록 반환
     * - 상의 + 하의 모두 매칭 가능한 스냅만 반환,
     */
    @GetMapping("/outfits/discover")
    public ResponseEntity<OutfitDiscoverResponseDto> discoverOutfits(
            @RequestParam(defaultValue = "10") int limit) {
        OutfitDiscoverResponseDto response = snapService.discoverOutfits(limit);
        return ResponseEntity.ok(response);
    }
}