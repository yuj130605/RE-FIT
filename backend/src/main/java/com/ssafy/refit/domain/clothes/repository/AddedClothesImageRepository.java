package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.AddedClothesImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AddedClothesImageRepository extends JpaRepository<AddedClothesImage, Long> {

    List<AddedClothesImage> findAllByClothes_ClothesIdOrderByImageIdAsc(Integer clothesId);

    List<AddedClothesImage> findAllByClothes_ClothesId(Integer clothesId);

    Optional<AddedClothesImage> findByImageIdAndClothes_ClothesId(Long imageId, Integer clothesId);

    // 옷 ID로 모든 추가 이미지 삭제
    void deleteAllByClothes_ClothesId(Integer clothesId);
}