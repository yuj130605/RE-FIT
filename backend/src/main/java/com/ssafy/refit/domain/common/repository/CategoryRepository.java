package com.ssafy.refit.domain.common.repository;

import com.ssafy.refit.domain.common.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Short> {

}
