package com.ssafy.refit.domain.auction.scheduler;

import com.ssafy.refit.domain.auction.service.AuctionClosingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.redisson.api.RLock;
import org.redisson.api.RedissonClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

/**
 * 경매 자동 종료 스케줄러
 * 실제 DB 종료 처리는 트랜잭션 프록시가 적용되는 AuctionClosingService에 위임한다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuctionSchedulerService {

    private final RedissonClient redissonClient;
    private final AuctionClosingService auctionClosingService;

    @Scheduled(cron = "0 * * * * *")
    public void closeExpiredAuctions() {
        RLock lock = redissonClient.getLock("auction:scheduler:close");

        try {
            // leaseTime을 고정하지 않아 작업이 길어져도 Watchdog이 락을 연장하도록 한다.
            boolean acquired = lock.tryLock(5, TimeUnit.SECONDS);
            if (!acquired) {
                log.debug("다른 인스턴스에서 경매 종료 작업을 실행 중입니다.");
                return;
            }

            log.info("경매 종료 스케줄러 시작");
            auctionClosingService.closeExpiredAuctions();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("경매 종료 스케줄러가 중단되었습니다.", e);
        } catch (RuntimeException e) {
            // 서비스의 트랜잭션은 이 지점에 도달하기 전에 이미 롤백된다.
            // 예외를 기록하고 다음 스케줄 주기에 다시 처리할 수 있도록 한다.
            log.error("경매 종료 처리에 실패했습니다. 다음 스케줄에서 재시도합니다.", e);
        } finally {
            if (lock.isHeldByCurrentThread()) {
                lock.unlock();
            }
        }
    }
}
