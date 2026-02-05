package com.ssafy.refit.domain.user.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.refit.domain.user.dto.AvatarJobDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import jakarta.annotation.PreDestroy;
import java.time.Duration;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Redis Queue에서 아바타 생성 작업을 가져와 처리하는 워커
 * - Polling 방식 (Separate Poller Thread)
 * - Processing 방식 (Unlimited Cached Thread Pool)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AvatarWorker implements ApplicationRunner {

    private final RedisTemplate<String, Object> redisTemplateForObject;
    private final AvatarService avatarService;
    private final ObjectMapper objectMapper;

    // Poller 스레드: 큐에서 작업을 가져오는 역할 (1명)
    private final ExecutorService poller = Executors.newSingleThreadExecutor();

    // Worker 스레드 풀: 가져온 작업을 비동기로 처리하는 역할 (제한 없음)
    private final ExecutorService workers = Executors.newCachedThreadPool();

    // 큐 대기 시간 설정 (블로킹 팝 타임아웃)
    private static final long POP_TIMEOUT_SECONDS = 5;

    @Override
    public void run(ApplicationArguments args) {
        poller.submit(this::pollingLoop);
    }

    @SuppressWarnings("null")
    private void pollingLoop() {
        log.info("아바타 생성 작업 Polling 시작 (Queue: {})", AvatarQueueService.QUEUE_NAME);
        while (!Thread.currentThread().isInterrupted()) {
            try {
                // 1. Queue Pop (Left Pop) - 큐가 비어있으면 null 반환
                Object jobObj = redisTemplateForObject.opsForList().leftPop(AvatarQueueService.QUEUE_NAME,
                        Duration.ofSeconds(POP_TIMEOUT_SECONDS));

                if (jobObj != null) {
                    // Object -> DTO 변환
                    AvatarJobDto job;
                    if (jobObj instanceof AvatarJobDto) {
                        job = (AvatarJobDto) jobObj;
                    } else {
                        job = objectMapper.convertValue(jobObj, AvatarJobDto.class);
                    }

                    log.info("아바타 작업 수신 - Job ID: {}, User ID: {}", job.getJobId(), job.getUserId());

                    // 2. 작업을 Worker 스레드 풀에 던지고 즉시 다음 Polling 수행
                    workers.submit(() -> processJob(job));
                }
            } catch (Exception e) {
                log.error("아바타 큐 polling 중 오류 발생", e);
                try {
                    Thread.sleep(1000); // 에러 발생 시 잠시 대기
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
            }
        }
    }

    @SuppressWarnings("null")
    private void processJob(AvatarJobDto job) {
        String imageKey = job.getImageKey();

        try {
            // Redis에서 이미지 데이터 조회
            Object imageBase64Obj = redisTemplateForObject.opsForValue().get(imageKey);

            if (imageBase64Obj == null) {
                log.warn("Image buffer expired or missing for Job ID: {}", job.getJobId());
                return;
            }

            String imageBase64 = imageBase64Obj.toString();

            // AI 서비스 호출 위임
            avatarService.processJobFromQueue(job.getUserId(), imageBase64, job.getRealismLevel());

        } catch (Exception e) {
            log.error("Failed to process avatar job {}", job.getJobId(), e);
        } finally {
            // Privacy Cleanup: 이미지 즉시 삭제
            try {
                redisTemplateForObject.delete(imageKey);
                log.info("Cleanup: Image deleted from Redis (Key: {})", imageKey);
            } catch (Exception e) {
                log.error("Failed to delete image key: {}", imageKey, e);
            }
        }
    }

    @PreDestroy
    public void shutdown() {
        poller.shutdownNow();
        workers.shutdown();
        try {
            if (!workers.awaitTermination(10, TimeUnit.SECONDS)) {
                workers.shutdownNow();
            }
        } catch (InterruptedException e) {
            workers.shutdownNow();
        }
    }
}
