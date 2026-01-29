package com.ssafy.refit.domain.product.repository;

import com.ssafy.refit.domain.product.entity.MusinsaProduct;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * 무신사 상품 리포지토리
 */
public interface MusinsaProductRepository extends JpaRepository<MusinsaProduct, Integer> {
    Optional<MusinsaProduct> findByGoodsNo(Integer goodsNo);
}
