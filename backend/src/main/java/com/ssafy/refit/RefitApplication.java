package com.ssafy.refit;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class RefitApplication {

	public static void main(String[] args) {
		// env/.env.local 파일 로드
		//System.setProperty("spring.config.import", "optional:file:env/.env.local[.properties]");
		SpringApplication.run(RefitApplication.class, args);
		// 잠깐테스트
		System.out.print("ci테스트");
	}

}
