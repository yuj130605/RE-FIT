package com.ssafy.refit.domain.product.controller;

import com.ssafy.refit.domain.product.dto.SnapListResponseDto;
import com.ssafy.refit.domain.product.service.SnapService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
}