package com.ssafy.refit.domain.fitting.repository;

import com.ssafy.refit.domain.fitting.entity.FittingJobClothes;
import com.ssafy.refit.domain.fitting.entity.FittingJobClothesId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * 피팅 작업-옷 중간 테이블 레포지토리
 */
@Repository
public interface FittingJobClothesRepository extends JpaRepository<FittingJobClothes, FittingJobClothesId> {
}
