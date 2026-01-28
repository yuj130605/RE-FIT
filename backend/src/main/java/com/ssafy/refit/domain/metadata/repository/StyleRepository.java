package com.ssafy.refit.domain.metadata.repository;

import com.ssafy.refit.domain.metadata.entity.Style;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * 스타일 리포지토리
 */
@Repository
public interface StyleRepository extends JpaRepository<Style, Short> {
}
