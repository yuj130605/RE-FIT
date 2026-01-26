package com.ssafy.refit;

import org.flywaydb.core.Flyway;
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
 * DB 통합 테스트 (db-smoke-test용)
 * MySQL + Flyway 마이그레이션이 정상적으로 동작하는지 확인
 */
@SpringBootTest
@ActiveProfiles("test")
@Tag("integration")
class DatabaseMigrationTest {

	@Autowired
	private DataSource dataSource;

	@Autowired
	private Flyway flyway;

	// Mail 서비스는 테스트에서 사용하지 않으므로 Mock으로 처리
	@MockitoBean
	private JavaMailSender javaMailSender;

	@Test
	void testDatabaseConnection() throws Exception {
		// DB 연결 확인
		assertNotNull(dataSource, "DataSource가 null이 아니어야 합니다");
		try (Connection connection = dataSource.getConnection()) {
			assertTrue(connection.isValid(2), "DB 연결이 유효해야 합니다");
		}
	}

	@Test
	void testFlywayMigration() {
		// Flyway 마이그레이션 성공 여부 확인
		assertNotNull(flyway, "Flyway가 null이 아니어야 합니다");

		var info = flyway.info();
		assertNotNull(info, "Flyway info가 null이 아니어야 합니다");

		var migrations = info.all();
		assertTrue(migrations.length > 0, "최소 1개 이상의 마이그레이션이 있어야 합니다");

		// 모든 마이그레이션이 성공했는지 확인
		var pending = info.pending();
		assertEquals(0, pending.length, "대기 중인 마이그레이션이 없어야 합니다 (모두 적용되어야 함)");
	}

}
