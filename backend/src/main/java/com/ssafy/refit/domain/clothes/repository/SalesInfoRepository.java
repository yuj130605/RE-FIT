package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SalesInfoRepository extends JpaRepository<SalesInfo, Integer> {
    Optional<SalesInfo> findByClothes_ClothesId(Integer clothesId);
}
