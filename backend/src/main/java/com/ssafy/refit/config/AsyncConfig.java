package com.ssafy.refit.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

/**
 * 비동기 처리 설정
 */
@Configuration
@EnableAsync
public class AsyncConfig {

    /**
     * 아바타 생성용 비동기 Task Executor
     * - 코어 스레드: 2개
     * - 최대 스레드: 5개
     * - 큐 용량: 100
     */
    @Bean(name = "avatarTaskExecutor")
    public Executor avatarTaskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(5);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("Avatar-Async-");
        executor.initialize();
        return executor;
    }
}
