package com.ssafy.refit.domain.clothes.controller;

import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.clothes.dto.*;
import com.ssafy.refit.domain.clothes.service.ClothesImageService;
import com.ssafy.refit.domain.clothes.service.ClothesService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.util.List;
import java.util.stream.Collectors;

/**
 * 의류(Clothes) 관련 API 요청을 처리하는 컨트롤러 클래스입니다.
 * 의류 등록, 조회, 수정, 삭제 및 판매 정보 관리 등의 기능을 제공합니다.
 */
@RestController
@RequestMapping("/api/clothes")
@RequiredArgsConstructor
public class ClothesController {

    private final ClothesService clothesService;
    private final ClothesImageService clothesImageService;

    /**
     * 내 옷을 등록합니다.
     *
     * @param wrapper 의류 등록 요청 정보를 담은 DTO
     * @param userId  인증된 사용자 ID
     * @return 성공 시 200 OK
     */
    @Operation(summary = "옷 등록", description = "Swagger에서 테스트 시: 'request[0].image'에 파일 선택, 'request[0].categoryId' 등 입력")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> registClothes(
            @Parameter(description = "의류 등록 정보 (배열 형태, 파일 포함)") @Valid @ModelAttribute ClothesRegistListRequest wrapper,
            BindingResult bindingResult,
            @AuthenticationPrincipal String userId) {

        if (bindingResult.hasErrors()) {
            String errorMessage = bindingResult.getAllErrors().stream()
                    .map(error -> {
                        String fieldName = ((FieldError) error).getField();
                        String message = error.getDefaultMessage();
                        return fieldName + ": " + message;
                    })
                    .collect(Collectors.joining(", "));
            throw new IllegalArgumentException(errorMessage);
        }

        clothesService.registClothes(wrapper.getRequest(), getUserId(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * 특정 의류의 상세 정보를 조회합니다.
     *
     * @param clothesId 조회할 의류 ID
     * @return 의류 상세 정보
     */
    @GetMapping("/{clothesId}")
    public ResponseEntity<ClothesAndSalesInfoDetailResponse> findClothesDetail(
            @PathVariable("clothesId") Integer clothesId,
            @AuthenticationPrincipal String userIdOrNull) {
        Integer userId = null;
        if (userIdOrNull != null && !userIdOrNull.equals("anonymousUser")) {
            userId = Integer.parseInt(userIdOrNull);
        }
        return ResponseEntity.ok(clothesService.findClothesDetail(clothesId, userId));
    }

    /**
     * 내 옷 정보를 수정합니다.
     *
     * @param clothesId 수정할 의류 ID
     * @param request   수정할 정보가 담긴 DTO
     * @param userId    인증된 사용자 ID
     * @return 성공 시 200 OK
     */
    @PutMapping(value = "/{clothesId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> updateClothes(@PathVariable Integer clothesId,
                                              @Valid @ModelAttribute ClothesUpdateRequest request,
            BindingResult bindingResult,
            @AuthenticationPrincipal String userId) {

        if (bindingResult.hasErrors()) {
            String errorMessage = bindingResult.getAllErrors().stream()
                    .map(error -> {
                        String fieldName = ((FieldError) error).getField();
                        String message = error.getDefaultMessage();
                        return fieldName + ": " + message;
                    })
                    .collect(Collectors.joining(", "));
            throw new IllegalArgumentException(errorMessage);
        }

        clothesService.updateClothes(clothesId, request, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * 의류 정보와 판매 정보를 한 번에 수정
     * @param clothesId 수정할 의류 ID
     * @param request   통합 수정 요청 DTO
     * @param userId    인증된 사용자 ID
     * @return 성공 시 200 OK
     */
    @PutMapping(value = "/{clothesId}/full", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> updateClothesAndSalesInfo(@PathVariable Integer clothesId,
                                                          @Valid @ModelAttribute ClothesAndSalesInfoUpdateRequest request,
            BindingResult bindingResult,
            @AuthenticationPrincipal String userId) {

        if (bindingResult.hasErrors()) {
            String errorMessage = bindingResult.getAllErrors().stream()
                    .map(error -> {
                        String fieldName = ((FieldError) error).getField();
                        String message = error.getDefaultMessage();
                        return fieldName + ": " + message;
                    })
                    .collect(Collectors.joining(", "));
            throw new IllegalArgumentException(errorMessage);
        }

        clothesService.updateClothesAndSalesInfo(clothesId, request, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * 의류의 공개 여부(Public/Private)를 전환합니다.
     *
     * @param clothesId 의류 ID
     * @param userId    인증된 사용자 ID
     * @return 성공 시 200 OK
     */
    @PatchMapping("/{clothesId}/toggle-visibility")
    public ResponseEntity<Void> toggleVisibility(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId) {
        clothesService.toggleVisibility(clothesId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * 내 옷을 삭제합니다.
     *
     * @param clothesId 삭제할 의류 ID
     * @param userId    인증된 사용자 ID
     * @return 성공 시 200 OK
     */
    @DeleteMapping("/{clothesId}")
    public ResponseEntity<Void> deleteClothes(@PathVariable Integer clothesId, @AuthenticationPrincipal String userId) {
        clothesService.deleteClothes(clothesId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

    /**
     * 특정 사용자의 옷 목록을 조회합니다.
     * - 본인: 공개 + 비공개 옷 모두 조회
     * - 타인: 공개 옷만 조회
     *
     * @param userId      조회할 사용자 ID
     * @param tokenUserId 인증된 사용자 ID (선택)
     * @param category    카테고리 ID 리스트
     * @param page        페이지 번호 (1부터 시작)
     * @param size        페이지 크기
     * @return 사용자의 옷 목록 응답
     */
    @GetMapping("/user/{userId}")
    public ResponseEntity<PageResponse<MyClothesFindAllResponse.ClothesItemResponse>> getUserClothes(
            @PathVariable Integer userId,
            @AuthenticationPrincipal(errorOnInvalidType = false) String tokenUserId,
            @RequestParam(required = false) List<Integer> category,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page - 1, size, Sort.by("createdAt").descending());
        PageResponse<MyClothesFindAllResponse.ClothesItemResponse> response = clothesService.findUserClothes(userId,
                tokenUserId, category, pageable);
        return ResponseEntity.ok(response);
    }

    /**
     * 전체 공개된 의류 목록을 검색 조건에 따라 조회합니다.
     *
     * @param keyword       검색어
     * @param majorCategory 대분류 카테고리 ID
     * @param subCategory   소분류 카테고리 ID
     * @param styleIds      스타일 ID 목록
     * @param minPrice      최소 가격
     * @param maxPrice      최대 가격
     * @param isOwner       내 게시물 여부
     * @param sort          정렬 기준 (LATEST, DEADLINE, POPULAR)
     * @param priceBasis    가격 기준 (PRICE, BID)
     * @param priceOrder    가격 정렬 (ASC, DESC)
     * @param page          페이지 번호 (1부터 시작)
     * @param limit         페이지 당 항목 수
     * @param userId        인증된 사용자 ID (선택)
     * @return 검색된 의류 목록
     */
    @GetMapping("/search")
    public ResponseEntity<PageResponse<ClothesFindAllResponse.ClothesItemResponse>> findAllPublicClothes(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer majorCategory,
            @RequestParam(required = false) Integer subCategory,
            @RequestParam(required = false) List<Integer> styleIds,
            @RequestParam(required = false) Integer minPrice,
            @RequestParam(required = false) Integer maxPrice,
            @RequestParam(defaultValue = "false") boolean isOwner,
            @Parameter(description = "정렬 기준: LATEST(최신순), DEADLINE(마감임박순), POPULAR(인기순)") @RequestParam(defaultValue = "LATEST") String sort,
            @Parameter(description = "가격 기준: PRICE(판매가), BID(입찰가) - 미지정 시 PRICE") @RequestParam(required = false) String priceBasis,
            @Parameter(description = "가격 정렬: ASC(낮은순), DESC(높은순) - 미지정 시 ASC") @RequestParam(required = false) String priceOrder,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit,
            @AuthenticationPrincipal(errorOnInvalidType = false) String userId) {
        Pageable pageable = PageRequest.of(page - 1, limit);

        PageResponse<ClothesFindAllResponse.ClothesItemResponse> response = clothesService
                .findAllClothes(
                        keyword, majorCategory, subCategory, styleIds,
                        minPrice, maxPrice, isOwner, sort, priceBasis, priceOrder, pageable, getUserIdOptional(userId));

        return ResponseEntity.ok(response);
    }

    /**
     * 상품에 추가 이미지를 등록합니다.
     *
     * @param request 추가 이미지 등록 정보를 담은 DTO
     * @param userId  인증된 사용자 ID
     * @return 성공 시 200 OK
     */
    @PostMapping(value = "/add-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> addImages(
            @ModelAttribute ClothesAddImageRequest request,
            @AuthenticationPrincipal String userId) {
        clothesService.addImages(request.getClothesId(), getUserId(userId), request.getImages());
        return ResponseEntity.ok().build();
    }

    /**
     * 판매 정보를 수정하거나 생성합니다.
     *
     * @param clothesId 의류 ID
     * @param userId    인증된 사용자 ID
     * @param request   판매 정보 (가격, 설명 등)
     * @return 성공 시 200 OK
     */
    @PatchMapping("/{clothesId}/sales-info")
    public ResponseEntity<Void> updateSalesInfo(
            @PathVariable Integer clothesId,
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody SalesInfoUpdateRequest request,
            BindingResult bindingResult) {

        if (bindingResult.hasErrors()) {
            String errorMessage = bindingResult.getAllErrors().stream()
                    .map(error -> {
                        String fieldName = ((FieldError) error).getField();
                        String message = error.getDefaultMessage();
                        return fieldName + ": " + message;
                    })
                    .collect(Collectors.joining(", "));
            throw new IllegalArgumentException(errorMessage);
        }
        clothesService.updateSalesInfo(clothesId, getUserId(userId), request);
        return ResponseEntity.ok().build();
    }

    /**
     * 추가 이미지를 삭제합니다.
     *
     * @param clothesId 의류 ID
     * @param imageId   삭제할 이미지 ID
     * @param userId    인증된 사용자 ID
     * @return 성공 시 204 No Content
     */
    @DeleteMapping("/{clothesId}/images/{imageId}")
    public ResponseEntity<Void> deleteAddedImage(
            @PathVariable Integer clothesId,
            @PathVariable Long imageId,
            @AuthenticationPrincipal String userId) {
        clothesImageService.deleteAddedImage(clothesId, imageId, getUserId(userId));
        return ResponseEntity.noContent().build();
    }

    /**
     * 추가 이미지를 대표 이미지와 스왑하여 대표 이미지를 변경합니다.
     *
     * @param clothesId 의류 ID
     * @param imageId   대표 이미지로 설정할 추가 이미지 ID
     * @param userId    인증된 사용자 ID
     * @return 성공 시 200 OK
     */
    @PatchMapping("/{clothesId}/images/{imageId}/make-main")
    public ResponseEntity<Void> makeMainBySwapping(
            @PathVariable Integer clothesId,
            @PathVariable Long imageId,
            @AuthenticationPrincipal String userId) {
        clothesImageService.swapMainWithAdded(clothesId, imageId, getUserId(userId));
        return ResponseEntity.ok().build();
    }

//    /**
//     * 초기 판매 정보를 등록합니다.
//     *
//     * @param clothesId 의류 ID
//     * @param userId    인증된 사용자 ID
//     * @param request   판매 등록 요청 정보
//     * @return 성공 시 200 OK
//     */
//    @PostMapping("/sales-info")
//    public ResponseEntity<Void> createSalesInfo(
//            @RequestParam Integer clothesId,
//            @AuthenticationPrincipal String userId,
//            @Valid @RequestBody SalesInfoCreateRequest request,
//            BindingResult bindingResult) {
//
//        if (bindingResult.hasErrors()) {
//            throw new IllegalArgumentException(bindingResult.getAllErrors().get(0).getDefaultMessage());
//        }
//
//        clothesService.createSalesInfo(clothesId, getUserId(userId), request);
//        return ResponseEntity.ok().build();
//    }

    private Integer getUserId(String userId) {
        if (userId == null || "anonymousUser".equals(userId)) {
            throw new IllegalArgumentException("사용자 정보를 찾을 수 없습니다.");
        }
        return Integer.parseInt(userId);
    }

    private Integer getUserIdOptional(String userId) {
        if (userId == null || "anonymousUser".equals(userId)) {
            return null;
        }
        return Integer.parseInt(userId);
    }
}
