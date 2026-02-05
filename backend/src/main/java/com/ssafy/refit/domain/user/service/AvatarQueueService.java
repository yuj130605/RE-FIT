package com.ssafy.refit.domain.user.service;

import com.ssafy.refit.domain.user.dto.AvatarJobDto;
import com.ssafy.refit.domain.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * 아바타 생성 작업을 Redis Queue에 등록하는 서비스
 * - Privacy 보호를 위해 이미지는 짧은 시간(TTL)만 유지
 * - 작업 분배를 위해 Job ID만 List에 Push
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AvatarQueueService {

    private final RedisTemplate<String, Object> redisTemplateForObject;

    // Privacy: 이미지는 10분 후 자동 삭제 (AI 처리 실패 시에도 잔존하지 않도록)
    private static final long IMAGE_TTL_MINUTES = 10;

    // Queue Name
    public static final String QUEUE_NAME = "queue:avatar:jobs";

    /**
     * 작업을 큐에 등록
     * 1. 10MB 이하 이미지 -> Base64
     * 2. Redis에 이미지 저장 (TTL 10분)
     * 3. Redis List에 Job ID Push
     */
    @SuppressWarnings("null")
    public void enqueueAvatarGeneration(User user, String base64Image, int realismLevel) {
        String jobId = UUID.randomUUID().toString();
        String imageKey = "job:" + jobId + ":image";

        // 1. 이미지 데이터를 Redis에 별도 저장 (Base64 인코딩됨)
        // Privacy: set with TTL (Expire)
        redisTemplateForObject.opsForValue().set(imageKey, base64Image, IMAGE_TTL_MINUTES, TimeUnit.MINUTES);

        log.info("Encrypted(Base64) Image stored in Redis with TTL (Key: {}, TTL: {} min)", imageKey,
                IMAGE_TTL_MINUTES);

        // 2. Job Metadata 생성 및 큐 등록
        AvatarJobDto job = AvatarJobDto.builder()
                .jobId(jobId)
                .userId(user.getUserId())
                .realismLevel(realismLevel)
                .imageKey(imageKey)
                .timestamp(System.currentTimeMillis())
                .build();

        // 3. Queue Push (Right Push)
        redisTemplateForObject.opsForList().rightPush(QUEUE_NAME, job);

        log.info("Avatar Job Enqueued: {} (User: {})", jobId, user.getUserId());
    }
}
