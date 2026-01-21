package com.ssafy.refit;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration;

@SpringBootApplication(exclude = {RedisAutoConfiguration.class})
public class RefitApplication {

	public static void main(String[] args) {
		// env/.env.local 파일 로드
		//System.setProperty("spring.config.import", "optional:file:env/.env.local[.properties]");
		SpringApplication.run(RefitApplication.class, args);
		// 잠깐테스트
	}

}
