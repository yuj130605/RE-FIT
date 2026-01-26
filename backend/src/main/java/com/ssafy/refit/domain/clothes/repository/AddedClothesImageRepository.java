package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.AddedClothesImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AddedClothesImageRepository extends JpaRepository<AddedClothesImage, Long> {

    List<AddedClothesImage> findAllByClothes_ClothesIdOrderByImageIdAsc(Integer clothesId);
    List<AddedClothesImage> findAllByClothes_ClothesId(Integer clothesId);
}

