package com.ssafy.refit;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import javax.sql.DataSource;
import java.sql.Connection;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Stage 1: DB 마이그레이션 게이트 (가장 중요)
 *
 * 목적:
 * - 깨끗한 DB에서 flyway migrate 성공
 * - flyway validate 성공 (체크섬 검증)
 * - pending migration 0개 확인
 *
 * 이 단계가 실패하면:
 * → 90% "마이그레이션 SQL 문법/순서/체크섬" 문제입니다.
 */
@SpringBootTest
@ActiveProfiles("test")
@Tag("migration")
@DisplayName("Stage 1: Flyway Migration Gate")
class FlywayMigrationGateTest {

    @Autowired
    private Flyway flyway;

    @Autowired
    private DataSource dataSource;

    @MockitoBean
    private JavaMailSender javaMailSender;

    @Test
    @DisplayName("1-1. Flyway 마이그레이션이 성공적으로 적용되어야 함")
    void flywayMigrationSuccess() {
        assertNotNull(flyway, "Flyway 빈이 존재해야 합니다");

        var info = flyway.info();
        assertNotNull(info, "Flyway info가 null이 아니어야 합니다");

        var all = info.all();
        assertTrue(all.length > 0, "최소 1개 이상의 마이그레이션이 있어야 합니다");

        System.out.println("Total migrations: " + all.length);
    }

    @Test
    @DisplayName("1-2. 대기 중인 마이그레이션이 없어야 함 (pending = 0)")
    void noPendingMigrations() {
        var info = flyway.info();
        var pending = info.pending();

        assertEquals(0, pending.length,
            "대기 중인 마이그레이션이 없어야 합니다. " +
            "pending이 있다면 마이그레이션이 완전히 적용되지 않은 것입니다.");

        System.out.println("Pending migrations: 0");
    }

    @Test
    @DisplayName("1-3. Flyway 체크섬 검증 통과 (validate)")
    void flywayValidateSuccess() {
        // 체크섬 불일치, 히스토리 불일치 등을 검증
        assertDoesNotThrow(() -> flyway.validate(),
            "Flyway validate가 성공해야 합니다. " +
            "실패하면 마이그레이션 파일이 수정되었거나 히스토리가 손상되었습니다.");

        System.out.println("Flyway checksum validation passed");
    }

    @Test
    @DisplayName("1-4. [선택] 마이그레이션으로 생성된 테이블 존재 확인")
    void migrationTablesExist() throws Exception {
        try (Connection conn = dataSource.getConnection()) {
            var meta = conn.getMetaData();
            var rs = meta.getTables(null, null, "%", new String[]{"TABLE"});

            int tableCount = 0;
            while (rs.next()) {
                String tableName = rs.getString("TABLE_NAME");
                // flyway_schema_history 제외
                if (!tableName.equalsIgnoreCase("flyway_schema_history")) {
                    tableCount++;
                    System.out.println("✅ Table exists: " + tableName);
                }
            }

            assertTrue(tableCount > 0,
                "마이그레이션으로 생성된 테이블이 최소 1개 이상 존재해야 합니다");

            System.out.println("✅ Total application tables: " + tableCount);
        }
    }
}
