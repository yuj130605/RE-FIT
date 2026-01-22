package com.ssafy.refit;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration",
		"spring.flyway.enabled=false",
		"jwt.secret=THIS_IS_A_VERY_LONG_SECRET_KEY_FOR_TESTS_1234567890",
		"spring.data.redis.host=${REDIS_HOST:localhost}",
		"spring.data.redis.port=${REDIS_PORT:6379}"
})
class RefitApplicationTests {

	@Test
	void contextLoads() {
	}

}
