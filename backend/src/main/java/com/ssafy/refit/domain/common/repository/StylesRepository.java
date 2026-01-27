package com.ssafy.refit.domain.common.repository;

import com.ssafy.refit.domain.common.entity.Style;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StylesRepository extends JpaRepository<Style, Short> {
}
