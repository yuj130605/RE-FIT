package com.ssafy.refit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * 기본 컨텍스트 로딩 테스트 (unit-test용)
 * DB, Redis, Mail 없이 애플리케이션 기동 여부만 확인
 */
@SpringBootTest(
	properties = {
		"spring.flyway.enabled=false"
	}
)
@EnableAutoConfiguration(exclude = {
	RedisAutoConfiguration.class,
})
@ActiveProfiles("test")
class RefitApplicationTests {

	@Test
	void contextLoads() {
		// 애플리케이션 컨텍스트가 정상적으로 로드되는지만 확인
	}

}
