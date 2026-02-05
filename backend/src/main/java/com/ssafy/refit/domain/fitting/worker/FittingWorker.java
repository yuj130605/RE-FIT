package com.ssafy.refit.domain.fitting.worker;

import com.ssafy.refit.domain.fitting.service.FittingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

import jakarta.annotation.PreDestroy;
import java.time.Duration;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class FittingWorker implements ApplicationRunner {

    private final RedisTemplate<String, Object> redisTemplateForObject;
    private final FittingService fittingService;

    // Poller 스레드: 큐에서 작업을 가져오는 역할 (1명)
    private final ExecutorService poller = Executors.newSingleThreadExecutor();

    // Worker 스레드 풀: 가져온 작업을 비동기로 처리하는 역할 (제한 없음 - 요청 들어오는 대로 전부 처리)
    private final ExecutorService workers = Executors.newCachedThreadPool();

    private static final String QUEUE_NAME = "queue:fitting";

    @Override
    public void run(ApplicationArguments args) {
        poller.submit(this::pollingLoop);
    }

    @SuppressWarnings("null")
    private void pollingLoop() {
        log.info("피팅 작업 Polling 시작 (Queue: {})", QUEUE_NAME);
        while (!Thread.currentThread().isInterrupted()) {
            try {
                // 1. Redis에서 작업 가져오기 (BLPOP - 최대 5초 대기)
                // 이 부분은 단일 스레드로 순차적으로 진행됨
                Object jobIdObj = redisTemplateForObject.opsForList().leftPop(QUEUE_NAME, Duration.ofSeconds(5));

                if (jobIdObj != null) {
                    Long jobId = Long.valueOf(jobIdObj.toString());
                    log.info("피팅 작업 수신 - jobId: {}", jobId);

                    // 2. 작업을 Worker 스레드 풀에 던지고 즉시 다음 Polling 수행 (비동기 처리)
                    workers.submit(() -> processJob(jobId));
                }
            } catch (Exception e) {
                log.error("피팅 큐 polling 중 오류 발생", e);
                try {
                    Thread.sleep(1000); // 에러 발생 시 잠시 대기
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
            }
        }
    }

    private void processJob(Long jobId) {
        try {
            fittingService.processJobFromQueue(jobId);
        } catch (Exception e) {
            log.error("피팅 작업 처리 중 오류 (JobId: {})", jobId, e);
            // 실패 처리 로직은 Service 내부나 여기에 추가 가능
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
