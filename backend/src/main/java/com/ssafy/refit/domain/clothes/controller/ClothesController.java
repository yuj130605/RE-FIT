package com.ssafy.refit.domain.clothes.controller;

import com.ssafy.refit.domain.clothes.dto.*;
import com.ssafy.refit.domain.clothes.service.ClothesImageService;
import com.ssafy.refit.domain.clothes.service.ClothesService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clothes")
@RequiredArgsConstructor
public class ClothesController {

    private final ClothesService clothesService;
    private final ClothesImageService clothesImageService;

    // 내 옷 등록
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> registClothes(@Valid @ModelAttribute ClothesRegistListRequest wrapper,
            @RequestParam Integer userId) {
        clothesService.registClothes(wrapper.getRequest(), userId);
        return ResponseEntity.ok().build();
    }

    // 옷 정보 상세 조회
    @GetMapping("/{clothesId}")
    public ResponseEntity<ClothesDetailResponse> findClothesDetail(
            @PathVariable Integer clothesId) {
        return ResponseEntity.ok(clothesService.findClothesDetail(clothesId));
    }

    // 내 옷 정보 수정
    @PutMapping(value = "/{clothesId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> updateClothes(@PathVariable Integer clothesId,
            @ModelAttribute ClothesUpdateRequest request,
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
            @RequestParam Integer userId) {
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
            @RequestParam(required = false) Integer userId) {
        Pageable pageable = PageRequest.of(page, limit, Sort.by("createdAt").descending());

        ClothesFindAllResponse response = clothesService.findAllClothes(
                keyword, majorCategory, subCategory, styleIds,
                saleType, minPrice, maxPrice, myPost,
                pageable, userId);

        return ResponseEntity.ok(response);
    }

    // 상품 추가 이미지 등록
    @PostMapping(value = "/add-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> addImages(
            @ModelAttribute ClothesAddImageRequest request,
            @RequestParam Integer userId) {
        clothesService.addImages(request.getClothesId(), userId, request.getImages());
        return ResponseEntity.ok().build();
    }

    // 판매 매물 정보 수정
    @PutMapping("/sale-info/{salesInfoId}")
    public ResponseEntity<Void> updateSaleInfo(
            @PathVariable Integer salesInfoId,
            @RequestParam Integer userId,
            @RequestBody SalesInfoUpdateRequest request) {
        clothesService.updateSaleInfo(salesInfoId, userId, request);
        return ResponseEntity.ok().build();
    }

    // 추가 이미지 삭제
    @DeleteMapping("/{clothesId}/images/{imageId}")
    public ResponseEntity<Void> deleteAddedImage(
            @PathVariable Integer clothesId,
            @PathVariable Long imageId,
            @RequestParam Integer userId) {
        clothesImageService.deleteAddedImage(clothesId, imageId, userId);
        return ResponseEntity.noContent().build();
    }

    // 추가 이미지를 대표이미지로 변경
    @PatchMapping("/{clothesId}/images/{imageId}/make-main")
    public ResponseEntity<Void> makeMainBySwapping(
            @PathVariable Integer clothesId,
            @PathVariable Long imageId,
            @RequestParam Integer userId) {
        clothesImageService.swapMainWithAdded(clothesId, imageId, userId);
        return ResponseEntity.ok().build();
    }

    // sales-infos 초기 등록
    @PostMapping("/sales-info")
    public ResponseEntity<Void> createSalesInfo(
            @RequestParam Integer clothesId,
            @RequestParam Integer userId,
            @RequestBody SalesInfoCreateRequest request) {
        clothesService.createSalesInfo(clothesId, userId, request);
        return ResponseEntity.ok().build();
    }
}