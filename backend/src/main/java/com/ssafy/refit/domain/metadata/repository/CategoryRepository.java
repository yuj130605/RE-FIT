package com.ssafy.refit.domain.metadata.repository;

import com.ssafy.refit.domain.metadata.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Short> {

}
