package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.domain.clothes.dto.*;
import com.ssafy.refit.domain.clothes.dto.SalesInfoUpdateRequest;
import org.springframework.data.domain.Pageable;

import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ClothesService {
    void registClothes(List<ClothesRegistRequest> request, Integer userId);

    void updateClothes(Integer clothesId, ClothesUpdateRequest request, Integer userId);

    ClothesFindAllResponse findAllClothes(
            String keyword,
            Integer majorCategory,
            Integer subCategory,
            List<Integer> styleIds,
            String saleType,
            Integer minPrice,
            Integer maxPrice,
            boolean myPost,
            Pageable pageable,
            Integer userId);

    MyClothesFindAllResponse findAllMyClothes(Integer userId, Pageable pageable);

    ClothesDetailResponse findClothesDetail(Integer clothesId);

    void deleteClothes(Integer clothesId, Integer userId);

    void toggleVisibility(Integer clothesId, Integer userId);

    void updateSaleInfo(Integer salesInfoId, Integer userId, SalesInfoUpdateRequest request);

    void addImages(Integer clothesId, Integer userId, List<MultipartFile> images);

    void createSalesInfo(Integer clothesId, Integer userId, SalesInfoCreateRequest request);
}
