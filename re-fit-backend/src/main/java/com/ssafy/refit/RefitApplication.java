package com.ssafy.refit;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.data.redis.RedisAutoConfiguration;

@SpringBootApplication(exclude = {RedisAutoConfiguration.class})
public class RefitApplication {

	public static void main(String[] args) {
		SpringApplication.run(RefitApplication.class, args);
	}

}
