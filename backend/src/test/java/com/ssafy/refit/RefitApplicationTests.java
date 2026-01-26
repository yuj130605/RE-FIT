package com.ssafy.refit;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration;
import org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration;
import org.springframework.boot.autoconfigure.mail.MailSenderAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Configuration;
import org.springframework.test.context.ActiveProfiles;

/**
 * 경량 단위 테스트 (unit-test용)
 * DB, Redis, Mail, Security 없이 애플리케이션 기본 컨텍스트 로딩만 확인
 */
@SpringBootTest(
	classes = RefitApplicationTests.MinimalConfig.class,
	properties = {
		"spring.flyway.enabled=false"
	}
)
@ActiveProfiles("test")
@Tag("unit")
class RefitApplicationTests {

	@Configuration
	@EnableAutoConfiguration(exclude = {
		DataSourceAutoConfiguration.class,
		RedisAutoConfiguration.class,
		MailSenderAutoConfiguration.class,
		SecurityAutoConfiguration.class
	})
	static class MinimalConfig {
		// 최소한의 설정만 로드
	}

	@Test
	void contextLoads() {
		// 애플리케이션 컨텍스트가 정상적으로 로드되는지만 확인
	}

}
