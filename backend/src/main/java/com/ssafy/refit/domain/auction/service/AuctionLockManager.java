package com.ssafy.refit.domain.auction.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.redisson.api.RLock;
import org.redisson.api.RedissonClient;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

/**
 * 같은 경매의 입찰과 종료가 동일한 임계 구역을 사용하도록 분산 락을 관리한다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AuctionLockManager {

    private static final String LOCK_PREFIX = "auction:lock:";
    private static final long WAIT_TIME_SECONDS = 5L;

    private final RedissonClient redissonClient;

    public void executeWithLock(Integer clothesId, Runnable action) {
        RLock lock = redissonClient.getLock(LOCK_PREFIX + clothesId);

        try {
            // leaseTime을 지정하지 않아 Redisson Watchdog이 처리 중 락을 연장하도록 한다.
            boolean acquired = lock.tryLock(WAIT_TIME_SECONDS, TimeUnit.SECONDS);
            if (!acquired) {
                log.warn("경매 락 획득 실패: clothesId={}", clothesId);
                throw new IllegalStateException("경매 처리 중입니다. 잠시 후 다시 시도해주세요.");
            }

            action.run();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("경매 락 대기 중 처리가 중단되었습니다.", e);
        } finally {
            if (lock.isHeldByCurrentThread()) {
                lock.unlock();
                log.debug("경매 락 해제: clothesId={}", clothesId);
            }
        }
    }
}
