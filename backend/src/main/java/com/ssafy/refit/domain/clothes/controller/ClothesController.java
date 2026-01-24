package com.ssafy.refit.domain.clothes.controller;

import com.ssafy.refit.domain.clothes.dto.ClothesFindAllResponse;
import com.ssafy.refit.domain.clothes.dto.MyClothesFindAllResponse;
import com.ssafy.refit.domain.clothes.dto.ClothesRegistRequest;
import com.ssafy.refit.domain.clothes.dto.ClothesUpdateRequest;
import com.ssafy.refit.domain.clothes.service.ClothesService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/clothes")
@RequiredArgsConstructor
public class ClothesController {

    private final ClothesService clothesService;

    // 등록된 옷 전체 조회
    @GetMapping("/all")
    public ResponseEntity<ClothesFindAllResponse> findAll() {
        return ResponseEntity.ok(clothesService.findAllClothes());
    }

    // 내 옷 등록
    @PostMapping
    public ResponseEntity<Void> registClothes(@RequestBody ClothesRegistRequest request,
                                              @RequestParam Integer userId) {
        clothesService.registClothes(request, userId);
        return ResponseEntity.ok().build();
    }

    // 내 옷 정보 수정
    @PutMapping("/{clothesId}")
    public ResponseEntity<Void> updateClothes(@PathVariable Integer clothesId,
                                                @RequestBody ClothesUpdateRequest request,
                                                @RequestParam Integer userId) {
        clothesService.updateClothes(clothesId, request, userId);
        return ResponseEntity.ok().build();
    }

    // 내 옷 목록 조회
    @GetMapping
    public ResponseEntity<MyClothesFindAllResponse> findAllMyClothes(
            @RequestParam Integer userId,
            @PageableDefault(size = 10) Pageable pageable) {
        return ResponseEntity.ok(clothesService.findAllMyClothes(userId, pageable));
    }

    // 내 옷 상세 조회
//    @GetMapping("/{clothesId}")
//    public ResponseEntity<MyClothesFindAllResponse.ClothesItemResponse> findClothesDetail(
//            @PathVariable Integer clothesId) {
//        return ResponseEntity.ok(clothesService.findClothesDetail(clothesId));
//    }

    // 내 옷 삭제
    @DeleteMapping("/{clothesId}")
    public ResponseEntity<Void> deleteClothes(@PathVariable Integer clothesId, @RequestParam Integer userId) {
        clothesService.deleteClothes(clothesId, userId);
        return ResponseEntity.ok().build();
    }
}