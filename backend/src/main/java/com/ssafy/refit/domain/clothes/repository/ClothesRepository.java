package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.Clothes;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClothesRepository extends JpaRepository<Clothes, Integer> {
    // is_private = 0 인 전체 옷 조회
//    List<Clothes> findAllByIsPrivate(Integer isPrivate);

    // 내 옷 목록 조회
    Page<Clothes> findAllByOwner_UserId(Integer userId, Pageable pageable);
}
