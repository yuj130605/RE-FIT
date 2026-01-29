package com.ssafy.refit.domain.clothes.controller;

import com.ssafy.refit.domain.clothes.dto.UsedSnapResponseDto;
import com.ssafy.refit.domain.clothes.service.ClothesRecommendService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/used")
@RequiredArgsConstructor
public class UsedSnapController {

    private final ClothesRecommendService clothesRecommendService;

    // 스냅 기반 중고 의류 추천 API (AI 연동)
    @GetMapping("/{snapId}")
    public ResponseEntity<UsedSnapResponseDto> getUsedItems(@PathVariable("snapId") Long snapId) {
        UsedSnapResponseDto response = clothesRecommendService.getRecommendedUsedItems(snapId);
        return ResponseEntity.ok(response);
    }
}
