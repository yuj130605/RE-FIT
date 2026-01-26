package com.ssafy.refit;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Stage 2: Infrastructure Smoke Test (DB + Redis 연결 게이트)
 *
 * 목적:
 * - DB ping / SELECT 1 성공
 * - Redis PING 또는 set/get 성공
 *
 * 이 단계가 실패하면:
 * → "서비스 readiness/네트워크/환경변수" 문제입니다.
 * → Docker 컨테이너가 안 떴거나, 포트가 막혔거나, 환경변수가 잘못됨
 */
@SpringBootTest
@ActiveProfiles("test")
@Tag("smoke")
@DisplayName("Stage 2: Infrastructure Smoke Test")
class InfrastructureSmokeTest {

    @Autowired
    private DataSource dataSource;

    @Autowired(required = false)
    private StringRedisTemplate stringRedisTemplate;

    @MockitoBean
    private JavaMailSender javaMailSender;

    @Test
    @DisplayName("2-1. MySQL 연결 성공 (ping)")
    void mysqlConnectionPing() throws Exception {
        assertNotNull(dataSource, "DataSource가 null이 아니어야 합니다");

        try (Connection connection = dataSource.getConnection()) {
            assertTrue(connection.isValid(2),
                "DB 연결이 유효해야 합니다 (timeout: 2초). " +
                "실패 시: MySQL 서버 상태/네트워크/DB URL 확인");

            System.out.println("✅ MySQL connection valid");
        }
    }

    @Test
    @DisplayName("2-2. MySQL 쿼리 실행 성공 (SELECT 1)")
    void mysqlQueryExecution() throws Exception {
        try (Connection connection = dataSource.getConnection();
             Statement stmt = connection.createStatement()) {

            boolean hasResult = stmt.execute("SELECT 1");
            assertTrue(hasResult,
                "SELECT 1은 결과를 반환해야 합니다. " +
                "연결은 되지만 쿼리 실행이 안 되는 경우를 감지합니다.");

            System.out.println("✅ MySQL query execution success");
        }
    }

    @Test
    @DisplayName("2-3. Redis 연결 및 set/get 성공")
    void redisConnectionAndOperation() {
        // Redis가 없으면 테스트를 SKIPPED로 표시
        assumeTrue(stringRedisTemplate != null,
            "⚠️ Redis is not available. " +
            "로컬 개발 환경에서는 SKIPPED 가능. " +
            "CI/CD 환경에서는 Redis가 필수입니다.");

        // Redis PING 테스트 (set/get)
        String testKey = "ci:infra:smoke:test";
        String testValue = "ping-pong";

        assertDoesNotThrow(() -> {
            stringRedisTemplate.opsForValue().set(testKey, testValue);
            String result = stringRedisTemplate.opsForValue().get(testKey);

            assertEquals(testValue, result,
                "Redis set/get이 정상 동작해야 합니다. " +
                "실패 시: Redis 서버 상태/포트/환경변수 확인");

            // 정리
            stringRedisTemplate.delete(testKey);

            System.out.println("✅ Redis set/get success");
        }, "Redis 연결 또는 명령 실행 중 예외가 발생하면 안 됩니다");
    }

    @Test
    @DisplayName("2-4. Redis TTL 설정 확인")
    void redisTtlOperation() {
        assumeTrue(stringRedisTemplate != null, "Redis가 필요한 테스트입니다");

        String testKey = "ci:infra:ttl:test";
        String testValue = "expire-test";

        assertDoesNotThrow(() -> {
            // 10초 TTL 설정
            stringRedisTemplate.opsForValue().set(testKey, testValue,
                java.time.Duration.ofSeconds(10));

            Long ttl = stringRedisTemplate.getExpire(testKey);
            assertNotNull(ttl, "TTL이 설정되어야 합니다");
            assertTrue(ttl > 0, "TTL이 0보다 커야 합니다");

            // 정리
            stringRedisTemplate.delete(testKey);

            System.out.println("✅ Redis TTL operation success");
        });
    }
}
