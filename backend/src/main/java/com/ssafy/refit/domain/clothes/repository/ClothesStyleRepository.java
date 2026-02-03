package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.ClothesStyle;
import com.ssafy.refit.domain.clothes.entity.ClothesStyleId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClothesStyleRepository extends JpaRepository<ClothesStyle, ClothesStyleId>, JpaSpecificationExecutor<ClothesStyle> {

    List<ClothesStyle> findByClothes_ClothesId(Integer clothesId);

    void deleteAllByClothes(Clothes clothes);

    void deleteAllByClothes_ClothesId(Integer clothesId);
}
