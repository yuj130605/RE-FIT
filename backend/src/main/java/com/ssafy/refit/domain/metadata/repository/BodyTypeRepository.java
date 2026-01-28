package com.ssafy.refit.domain.metadata.repository;

import com.ssafy.refit.domain.metadata.entity.BodyType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * 체형 리포지토리
 */
@Repository
public interface BodyTypeRepository extends JpaRepository<BodyType, Short> {
}
