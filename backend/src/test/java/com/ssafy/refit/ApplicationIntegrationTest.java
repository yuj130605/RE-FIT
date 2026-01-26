package com.ssafy.refit;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Stage 3: Application Integration Test (애플리케이션 통합 테스트)
 *
 * 목적:
 * - JPA EntityManager 동작 확인
 * - Repository/Service 계층 테스트
 * - (선택) API 레벨 테스트
 *
 * 이 단계는:
 * → 개발팀 영역 (비즈니스 로직 검증)
 * → 릴리즈 게이트 성격 (배포 전 최종 검증)
 */
@SpringBootTest
@ActiveProfiles("test")
@Tag("integration")
@DisplayName("Stage 3: Application Integration Test")
class ApplicationIntegrationTest {

    @PersistenceContext
    private EntityManager em;

    @MockitoBean
    private JavaMailSender javaMailSender;

    @Test
    @DisplayName("3-1. JPA EntityManager 동작 확인")
    void jpaEntityManagerWorks() {
        assertNotNull(em, "EntityManager가 null이 아니어야 합니다");

        Object result = em.createNativeQuery("SELECT 1").getSingleResult();
        assertNotNull(result,
            "JPA native query 결과가 null이면 안 됩니다. " +
            "JPA가 정상적으로 동작하지 않는 경우입니다.");

        System.out.println("✅ JPA EntityManager works");
    }

    @Test
    @DisplayName("3-2. JPA 트랜잭션 동작 확인")
    void jpaTransactionWorks() {
        // 실제 엔티티가 있다면 간단한 save/find 테스트 추가 가능
        // 예: userRepository.save(...) 후 userRepository.findById(...)

        assertDoesNotThrow(() -> {
            em.createNativeQuery("SELECT COUNT(*) FROM users").getSingleResult();
        }, "트랜잭션 내에서 쿼리 실행이 가능해야 합니다");

        System.out.println("✅ JPA transaction works");
    }

    // TODO: 실제 Repository/Service 계층 테스트 추가
    // @Test
    // @DisplayName("3-3. UserRepository CRUD 테스트")
    // void userRepositoryCrud() { ... }

    // TODO: API 레벨 테스트 (선택)
    // @Test
    // @DisplayName("3-4. /api/users GET 요청 테스트")
    // void getUsersApiTest() { ... }
}
