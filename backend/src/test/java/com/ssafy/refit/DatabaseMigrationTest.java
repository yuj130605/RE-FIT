package com.ssafy.refit;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.data.redis.core.StringRedisTemplate;

import javax.sql.DataSource;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.flywaydb.core.Flyway;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.sql.Connection;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Tag("integration")
class DatabaseMigrationTest {

    @Autowired
    private DataSource dataSource;

    @Autowired
    private Flyway flyway;

    @PersistenceContext
    private EntityManager em;

    @Autowired(required = false)
    private StringRedisTemplate stringRedisTemplate;

    //빈 요구 때문 Mock 처리
    @MockitoBean
    private JavaMailSender javaMailSender;

    @Test
    void mysqlConnectionTest() throws Exception {
        assertNotNull(dataSource, "DataSource가 null이 아니어야 합니다");

        try (Connection connection = dataSource.getConnection()) {
            assertTrue(connection.isValid(2), "DB 연결이 유효해야 합니다");

            // "연결은 되는데 쿼리가 안 되는" 케이스 방지용
            try (Statement stmt = connection.createStatement()) {
                boolean hasResult = stmt.execute("SELECT 1");
                assertTrue(hasResult, "SELECT 1은 결과를 반환해야 합니다");
            }
        }
    }

    @Test
    void flywayMigrationValid() {
        assertNotNull(flyway, "Flyway가 null이 아니어야 합니다");

        var info = flyway.info();
        assertNotNull(info, "Flyway info가 null이 아니어야 합니다");

        var all = info.all();
        assertTrue(all.length > 0, "최소 1개 이상의 마이그레이션이 있어야 합니다");

        var pending = info.pending();
        assertEquals(0, pending.length, "대기 중인 마이그레이션이 없어야 합니다");

        // 무결성 검증(체크섬/히스토리 불일치 등)
        flyway.validate();
    }

    @Test
    void jpaEntityManagerCheck() {
        assertNotNull(em, "EntityManager가 null이 아니어야 합니다");

        Object result = em.createNativeQuery("SELECT 1").getSingleResult();
        assertNotNull(result, "JPA native query 결과가 null이면 안 됩니다");
    }

    @Test
    void redis() {
        String key = "ci:redis:ping";
        stringRedisTemplate.opsForValue().set(key, "1");
        String value = stringRedisTemplate.opsForValue().get(key);

        assertEquals("1", value, "Redis set/get이 정상 동작해야 합니다");
    }
}
