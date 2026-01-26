package com.ssafy.refit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/**
 * 기본 컨텍스트 로딩 테스트 (unit-test용)
 * DB 없이 애플리케이션 기동 여부만 확인
 */
@SpringBootTest(
	properties = {
		"spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration",
		"spring.flyway.enabled=false"
	}
)
@ActiveProfiles("test")
class RefitApplicationTests {

	@MockitoBean
	JavaMailSender javaMailSender;

	@Test
	void contextLoads() {
		// 애플리케이션 컨텍스트가 정상적으로 로드되는지만 확인
	}

}
