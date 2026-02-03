package com.ssafy.refit.domain.fitting.repository;

import com.ssafy.refit.domain.fitting.entity.FittingJob;
import com.ssafy.refit.domain.fitting.entity.FittingJobStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * 피팅 작업 레포지토리
 */
@Repository
public interface FittingJobRepository extends JpaRepository<FittingJob, Long> {

        /**
         * 사용자의 피팅 작업 목록 조회 (최신순) - clothesList 포함
         */
        @Query("SELECT DISTINCT j FROM FittingJob j " +
                        "LEFT JOIN FETCH j.clothesList cl " +
                        "LEFT JOIN FETCH cl.clothes c " +
                        "LEFT JOIN FETCH c.category " +
                        "WHERE j.user.userId = :userId " +
                        "ORDER BY j.createdAt DESC")
        List<FittingJob> findByUserUserIdOrderByCreatedAtDesc(@Param("userId") Integer userId);

        /**
         * 사용자의 특정 피팅 작업 조회 - clothesList 포함
         */
        @Query("SELECT j FROM FittingJob j " +
                        "LEFT JOIN FETCH j.clothesList cl " +
                        "LEFT JOIN FETCH cl.clothes c " +
                        "LEFT JOIN FETCH c.category " +
                        "WHERE j.id = :id AND j.user.userId = :userId")
        Optional<FittingJob> findByIdAndUserUserId(@Param("id") Long id, @Param("userId") Integer userId);

        /**
         * 특정 상태의 작업 목록 조회
         */
        List<FittingJob> findByStatus(FittingJobStatus status);

        /**
         * 사용자의 진행 중인 작업 조회 (PENDING 또는 PROCESSING)
         */
        @Query("SELECT j FROM FittingJob j " +
                        "LEFT JOIN FETCH j.clothesList cl " +
                        "LEFT JOIN FETCH cl.clothes c " +
                        "LEFT JOIN FETCH c.category " +
                        "WHERE j.user.userId = :userId " +
                        "AND j.status IN (com.ssafy.refit.domain.fitting.entity.FittingJobStatus.PENDING, " +
                        "com.ssafy.refit.domain.fitting.entity.FittingJobStatus.PROCESSING) " +
                        "ORDER BY j.createdAt DESC")
        Optional<FittingJob> findActiveJobByUserId(@Param("userId") Integer userId);
}
