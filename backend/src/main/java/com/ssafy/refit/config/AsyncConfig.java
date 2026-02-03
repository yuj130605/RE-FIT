package com.ssafy.refit.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

/**
 * 비동기 처리 설정
 * AI 분석 작업을 위한 스레드풀 구성
 */
@Configuration
@EnableAsync
public class AsyncConfig {

    /**
     * AI 옷장 분석용 Executor
     * - 사용처: AiAnalysisListener (옷 등록 시 자동 분석)
     * - 특징: 빠른 처리가 중요하며 요청량이 많을 수 있음
     */
    @Bean("aiAnalysisExecutor")
    public Executor aiAnalysisExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(5);
        executor.setMaxPoolSize(10);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("Ai-Analysis-");
        executor.initialize();
        return executor;
    }

    /**
     * 아바타 생성용 Executor
     * - 사용처: AvatarService (사용자 아바타 생성)
     * - 특징: 생성 시간이 길 수 있으므로 별도 풀로 분리하여 다른 작업에 영향 최소화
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

    /**
     * 가상 피팅용 Executor
     * - 사용처: FittingService (가상 피팅 수행)
     * - 특징: AI 서버 호출 등 시간이 소요됨
     */
    @Bean(name = "fittingTaskExecutor")
    public Executor fittingTaskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(5);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("Fitting-Async-");
        executor.initialize();
        return executor;
    }
}
