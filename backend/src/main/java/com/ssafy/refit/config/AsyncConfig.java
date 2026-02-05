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
     * AI 옷장 분석용 Executor,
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
     * - 특징: 외부 API(Gemini) 호출로 I/O 바운드 작업, 자원 제한 완화
     * - Core=Max 동일 설정으로 요청 즉시 스레드 생성
     */
    @Bean(name = "avatarTaskExecutor")
    public Executor avatarTaskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(50);
        executor.setMaxPoolSize(50);
        executor.setQueueCapacity(Integer.MAX_VALUE); // 요청 거부 없이 모두 수용
        executor.setThreadNamePrefix("Avatar-Async-");
        executor.initialize();
        return executor;
    }

    /**
     * 가상 피팅용 Executor
     * - 사용처: FittingService (가상 피팅 수행)
     * - 특징: 외부 API(Gemini) 호출로 I/O 바운드 작업, 자원 제한 완화
     * - Core=Max 동일 설정으로 요청 즉시 스레드 생성
     */
    @Bean(name = "fittingTaskExecutor")
    public Executor fittingTaskExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(50);
        executor.setMaxPoolSize(50);
        executor.setQueueCapacity(Integer.MAX_VALUE); // 요청 거부 없이 모두 수용
        executor.setThreadNamePrefix("Fitting-Async-");
        executor.initialize();
        return executor;
    }
}
