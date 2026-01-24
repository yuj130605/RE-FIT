package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.domain.clothes.dto.ClothesFindAllResponse;
import org.springframework.data.domain.Pageable;

import com.ssafy.refit.domain.clothes.dto.MyClothesFindAllResponse;
import com.ssafy.refit.domain.clothes.dto.ClothesRegistRequest;
import com.ssafy.refit.domain.clothes.dto.ClothesUpdateRequest;

public interface ClothesService {
    void registClothes(ClothesRegistRequest request, Integer userId);

    void updateClothes(Integer clothesId, ClothesUpdateRequest request, Integer userId);

    ClothesFindAllResponse findAllClothes();

    MyClothesFindAllResponse findAllMyClothes(Integer userId, Pageable pageable);

//    MyClothesFindAllResponse.ClothesItemResponse findClothesDetail(Integer clothesId);

    void deleteClothes(Integer clothesId, Integer userId);
}
