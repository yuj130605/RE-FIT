package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.domain.clothes.dto.*;
import com.ssafy.refit.domain.clothes.dto.SalesInfoUpdateRequest;
import org.springframework.data.domain.Pageable;

import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ClothesService {
    /**
     * 새로운 의류를 등록합니다.
     *
     * @param request 의류 등록 요청 리스트
     * @param userId  등록하는 사용자의 ID
     */
    void registClothes(List<ClothesRegistRequest> request, Integer userId);

    /**
     * 기존 의류 정보를 수정합니다.
     *
     * @param clothesId 수정할 의류의 ID
     * @param request   수정할 정보가 담긴 DTO
     * @param userId    수정을 요청한 사용자의 ID
     */
    void updateClothes(Integer clothesId, ClothesUpdateRequest request, Integer userId);

    /**
     * 조건에 맞는 의류 목록을 조회합니다 (전체 공개, 필터링 가능).
     *
     * @param keyword       검색어 (제품명 등)
     * @param majorCategory 대분류 ID
     * @param subCategory   소분류 ID
     * @param styleIds      스타일 ID 리스트
     * @param minPrice      최소 가격
     * @param maxPrice      최대 가격
     * @param myPost        자신의 게시글만 조회 여부
     * @param pageable      페이지네이션 정보
     * @param userId        조회를 요청한 사용자 ID (비회원 null 가능)
     * @return 조회된 의류 목록 응답
     */
    ClothesFindAllResponse findAllClothes(
            String keyword,
            Integer majorCategory,
            Integer subCategory,
            List<Integer> styleIds,
            Integer minPrice,
            Integer maxPrice,
            boolean myPost,
            Pageable pageable,
            Integer userId);

    /**
     * 특정 사용자가 등록한 의류 목록을 조회합니다.
     *
     * @param userId   사용자 ID
     * @param pageable 페이지네이션 정보
     * @return 사용자의 의류 목록 응답
     */
    MyClothesFindAllResponse findAllMyClothes(Integer userId, Pageable pageable);

    /**
     * 의류 상세 정보를 조회합니다.
     *
     * @param clothesId 의류 ID
     * @return 의류 상세 정보 응답
     */
    ClothesAndSalesInfoDetailResponse findClothesDetail(Integer clothesId, Integer userId);

    /**
     * 의류를 삭제합니다.
     *
     * @param clothesId 삭제할 의류 ID
     * @param userId    삭제를 요청한 사용자 ID
     */
    void deleteClothes(Integer clothesId, Integer userId);

    /**
     * 의류의 공개/비공개 상태를 토글합니다.
     *
     * @param clothesId 의류 ID
     * @param userId    요청한 사용자 ID
     */
    void toggleVisibility(Integer clothesId, Integer userId);

    /**
     * 판매 정보를 수정합니다.
     *
     * @param salesInfoId 판매 정보 ID
     * @param userId      수정을 요청한 사용자 ID
     * @param request     수정할 판매 정보 DTO
     */
    void updateSaleInfo(Integer salesInfoId, Integer userId, SalesInfoUpdateRequest request);

    /**
     * 의류에 추가 이미지를 등록합니다.
     *
     * @param clothesId 의류 ID
     * @param userId    요청한 사용자 ID
     * @param images    업로드할 이미지 파일 리스트
     */
    void addImages(Integer clothesId, Integer userId, List<MultipartFile> images);

    /**
     * 판매 정보를 새로 생성합니다.
     *
     * @param clothesId 의류 ID
     * @param userId    요청한 사용자 ID
     * @param request   생성할 판매 정보 DTO
     */
    void createSalesInfo(Integer clothesId, Integer userId, SalesInfoCreateRequest request);
}
