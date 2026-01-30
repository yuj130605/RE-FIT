package com.ssafy.refit.domain.clothes.repository;

import com.ssafy.refit.domain.clothes.entity.Clothes;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * 의류(Clothes) 데이터 접근을 위한 리포지토리 인터페이스입니다.
 * JpaRepository와 JpaSpecificationExecutor를 상속받아 기본 CRUD 및 동적 쿼리 기능을 제공합니다.
 */
@Repository
public interface ClothesRepository extends JpaRepository<Clothes, Integer>, JpaSpecificationExecutor<Clothes> {

    /**
     * 특정 소유자(User)의 의류 목록을 페이지네이션하여 조회합니다.
     *
     * @param userId   소유자(User) ID
     * @param pageable 페이지네이션 정보
     * @return 해당 사용자의 의류 목록 (Page)
     */
    Page<Clothes> findAllByOwner_UserId(Integer userId, Pageable pageable);

    /**
     * 특정 사용자의 옷 목록을 카테고리로 필터링하여 조회
     */
    Page<Clothes> findAllByOwner_UserIdAndCategory_CategoryIdIn(
        Integer userId, 
        List<Integer> categoryIds, 
        Pageable pageable
    );

    /**
     * 특정 사용자의 공개된 옷 목록 조회 (타인의 옷장용)
     */
    @Query("SELECT c FROM Clothes c " +
           "WHERE c.owner.userId = :userId " +
           "AND c.isPrivate = false " +
           "AND (:categoryIds IS NULL OR c.category.categoryId IN :categoryIds)")
    Page<Clothes> findPublicClothesByUser(
        @Param("userId") Integer userId,
        @Param("categoryIds") List<Integer> categoryIds,
        Pageable pageable
    );
}
