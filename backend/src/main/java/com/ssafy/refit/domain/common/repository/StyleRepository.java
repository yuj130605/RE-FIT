package com.ssafy.refit.domain.common.repository;

import com.ssafy.refit.domain.common.entity.Style;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * 스타일 리포지토리
 */
public interface StyleRepository extends JpaRepository<Style, Short> {
}
