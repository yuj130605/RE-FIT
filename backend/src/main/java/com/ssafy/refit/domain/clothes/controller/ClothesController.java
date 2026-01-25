package com.ssafy.refit.domain.clothes.controller;

import com.ssafy.refit.domain.clothes.dto.*;
import com.ssafy.refit.domain.clothes.service.ClothesService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/clothes")
@RequiredArgsConstructor
public class ClothesController {

    private final ClothesService clothesService;

    // 내 옷 등록
    @PostMapping
    public ResponseEntity<Void> registClothes(@RequestBody ClothesRegistRequest request,
                                              @RequestParam Integer userId) {
        clothesService.registClothes(request, userId);
        return ResponseEntity.ok().build();
    }

    // 옷 정보 상세 조회
    @GetMapping("/{clothesId}")
    public ResponseEntity<ClothesDetailResponse> findClothesDetail(
            @PathVariable Integer clothesId) {
        return ResponseEntity.ok(clothesService.findClothesDetail(clothesId));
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

    // 옷 공개 여부 전환
    @PatchMapping("/{clothesId}/toggle-visibility")
    public ResponseEntity<Void> toggleVisibility(
            @PathVariable Integer clothesId,
            @RequestParam Integer userId
    ) {
        clothesService.toggleVisibility(clothesId, userId);
        return ResponseEntity.ok().build();
    }

    // 내 옷 삭제
    @DeleteMapping("/{clothesId}")
    public ResponseEntity<Void> deleteClothes(@PathVariable Integer clothesId, @RequestParam Integer userId) {
        clothesService.deleteClothes(clothesId, userId);
        return ResponseEntity.ok().build();
    }

    // 전체 공개 옷 리스트
    @GetMapping("/search")
    public ResponseEntity<ClothesFindAllResponse> findAllPublicClothes(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer majorCategory,
            @RequestParam(required = false) Integer subCategory,
            @RequestParam(required = false) List<Integer> styleIds,
            @RequestParam(required = false) String saleType,
            @RequestParam(required = false) Integer minPrice,
            @RequestParam(required = false) Integer maxPrice,
            @RequestParam(defaultValue = "false") boolean myPost,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int limit,
            @RequestParam(required = false) Integer userId
    ) {
        Pageable pageable = PageRequest.of(page, limit, Sort.by("createdAt").descending());

        ClothesFindAllResponse response = clothesService.findAllClothes(
                keyword, majorCategory, subCategory, styleIds,
                saleType, minPrice, maxPrice, myPost,
                pageable, userId);

        return ResponseEntity.ok(response);
    }

    // 판매 상품 추가 이미지 등록 /add-image
    @PostMapping(value = "/add-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> addImages(
            @RequestParam Integer clothesId,
            @RequestParam Integer userId,
            @RequestPart("images") List<MultipartFile> images
    ) {
        clothesService.addImages(clothesId, userId, images);
        return ResponseEntity.ok().build();
    }

    // 판매 매물 정보 수정
    @PutMapping("/sale-info/{salesInfoId}")
    public ResponseEntity<Void> updateSaleInfo(
            @PathVariable Integer salesInfoId,
            @RequestParam Integer userId,
            @RequestBody SalesInfoUpdateRequest request
    ) {
        clothesService.updateSaleInfo(salesInfoId, userId, request);
        return ResponseEntity.ok().build();
    }
}