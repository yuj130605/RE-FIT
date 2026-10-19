package com.ssafy.refit.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * 스케줄링 설정
 * Spring의 @Scheduled 어노테이션 활성화
 */
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "auction.scheduling.enabled", havingValue = "true", matchIfMissing = true)
public class SchedulingConfig {
}
