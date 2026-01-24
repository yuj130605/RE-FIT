package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.ClothesStyle;
import com.ssafy.refit.domain.clothes.entity.ClothesStyleId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClothesStyleRepository extends JpaRepository<ClothesStyle, ClothesStyleId> {

    List<ClothesStyle> findByClothes_ClothesId(Integer clothesId);
}
