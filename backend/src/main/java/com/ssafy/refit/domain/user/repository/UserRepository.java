package com.ssafy.refit.domain.user.repository;

import com.ssafy.refit.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * 사용자 리포지토리
 */
@Repository
public interface UserRepository extends JpaRepository<User, Integer> {

    /**
     * 이메일로 사용자 조회
     */
    Optional<User> findByEmail(String email);

    /**
     * 이메일 중복 확인
     */
    boolean existsByEmail(String email);

    /**
     * 닉네임 중복 확인
     */
    boolean existsByNickname(String nickname);

    /**
     * Provider ID로 사용자 조회 (소셜 로그인용)
     */
    Optional<User> findByProviderId(String providerId);

    /**
     * ID로 사용자 조회 (BodyType fetch join)
     */
    @Query("SELECT u FROM User u LEFT JOIN FETCH u.bodyType WHERE u.userId = :userId")
    Optional<User> findByIdWithBodyType(@Param("userId") Integer userId);
}
