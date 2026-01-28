package com.ssafy.refit.config;

import org.redisson.Redisson;
import org.redisson.api.RedissonClient;
import org.redisson.config.Config;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Redisson 설정 클래스
 */
@Configuration
public class RedissonConfig {

    @Value("${spring.data.redis.host}")
    private String redisHost;

    @Value("${spring.data.redis.port}")
    private int redisPort;

    /**
     * RedissonClient 빈 등록
     * 
     * RedissonClient는 분산 락을 생성하고 관리하는 핵심 객체입니다.
     * 
     * @return RedissonClient 인스턴스
     */
    @Bean
    public RedissonClient redissonClient() {
        // Redisson 설정 객체 생성
        Config config = new Config();

        // Single Server 모드로 설정
        // Redis 서버가 1대인 경우 사용
        // 프로덕션에서는 Cluster 또는 Sentinel 모드 사용 권장
        config.useSingleServer()
                // Redis 서버 주소
                // "redis://" 프로토콜 필수
                .setAddress("redis://" + redisHost + ":" + redisPort)

                // 연결 풀 최소 크기 (기본값: 32)
                // 최소 몇 개의 연결을 유지할지 설정
                .setConnectionMinimumIdleSize(10)

                // 연결 풀 최대 크기 (기본값: 64)
                // 최대 몇 개의 연결을 생성할지 설정
                .setConnectionPoolSize(50)

                // 연결 타임아웃 (밀리초)
                // Redis 서버 연결 시도 시 최대 대기 시간
                .setConnectTimeout(10000)

                // 응답 타임아웃 (밀리초)
                // Redis 명령 실행 시 최대 대기 시간
                .setTimeout(3000)

                // 재시도 시도 횟수
                // 연결 실패 시 몇 번 재시도할지 설정
                .setRetryAttempts(3)

                // 재시도 간격 (밀리초)
                // 재시도 사이의 대기 시간
                .setRetryInterval(1500);

        // Redisson 클라이언트 생성 및 반환
        return Redisson.create(config);
    }
}
