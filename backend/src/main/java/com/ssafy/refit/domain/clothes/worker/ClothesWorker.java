package com.ssafy.refit.domain.clothes.worker;

import com.ssafy.refit.domain.clothes.event.AiAnalysisListener;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class ClothesWorker implements ApplicationRunner {

    private final RedisTemplate<String, Object> redisTemplateForObject;
    private final AiAnalysisListener aiAnalysisListener;

    // Poller 스레드: 큐에서 작업을 가져오는 역할 (1명)
    private final ExecutorService poller = Executors.newSingleThreadExecutor();

    // Worker 스레드 풀: 가져온 작업을 비동기로 처리하는 역할 (최대 10명 - AsyncConfig 설정 참고)
    private final ExecutorService workers = Executors.newFixedThreadPool(10);

    private static final String QUEUE_NAME = "queue:clothes-analysis";

    @Override
    public void run(ApplicationArguments args) {
        poller.submit(this::pollingLoop);
    }

    @SuppressWarnings("null")
    private void pollingLoop() {
        log.info("옷 분석 작업 Polling 시작 (Queue: {})", QUEUE_NAME);
        while (!Thread.currentThread().isInterrupted()) {
            try {
                // 1. Redis에서 작업 가져오기 (BLPOP - 최대 5초 대기)
                Object clothesIdObj = redisTemplateForObject.opsForList().leftPop(QUEUE_NAME, Duration.ofSeconds(5));

                if (clothesIdObj != null) {
                    Integer clothesId = Integer.valueOf(clothesIdObj.toString());
                    log.info("옷 분석 작업 수신 - clothesId: {}", clothesId);

                    // 2. 작업을 Worker 스레드 풀에 던지고 즉시 다음 Polling 수행
                    workers.submit(() -> processJob(clothesId));
                }
            } catch (Exception e) {
                log.error("옷 분석 큐 polling 중 오류 발생", e);
                try {
                    Thread.sleep(1000); // 에러 발생 시 잠시 대기
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
            }
        }
    }

    private void processJob(Integer clothesId) {
        try {
            aiAnalysisListener.processAnalysisFromQueue(clothesId);
        } catch (Exception e) {
            log.error("옷 분석 작업 처리 중 오류 (ClothesId: {})", clothesId, e);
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
