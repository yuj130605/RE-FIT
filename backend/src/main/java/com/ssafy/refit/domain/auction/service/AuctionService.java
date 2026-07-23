package com.ssafy.refit.domain.auction.service;

import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.auction.dto.AuctionCacheDto;
import com.ssafy.refit.domain.auction.dto.BidDto;
import com.ssafy.refit.domain.auction.dto.BidRequestDto;
import com.ssafy.refit.domain.auction.entity.Bid;
import com.ssafy.refit.domain.auction.repository.BidsRepository;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import com.ssafy.refit.domain.notification.entity.NotificationType;
import com.ssafy.refit.domain.notification.service.NotificationService;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.redisson.api.RLock;
import org.redisson.api.RedissonClient;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuctionService {

    private final SalesInfoRepository salesInfoRepository;
    private final BidsRepository bidsRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    // Redis 캐싱 서비스
    // 입찰 정보를 Redis에 캐싱하여 빠른 조회 제공
    private final AuctionCacheService auctionCacheService;
    private final TransactionTemplate transactionTemplate;
    private final PlatformTransactionManager transactionManager;

    // Redisson 클라이언트 (분산 락)
    // 동시 입찰 시 race condition 방지
    private final RedissonClient redissonClient;

    // 입찰하기 (분산 락 적용)
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public void placeBid(Integer clothesId, Integer userId, BidRequestDto dto) {
        // 분산 락 객체 생성
        // 락 키: "auction:lock:{clothesId}"
        String lockKey = "auction:lock:" + clothesId;
        RLock lock = redissonClient.getLock(lockKey);

        try {
            // 락 획득 시도
            // tryLock(waitTime, leaseTime, timeUnit)
            boolean acquired = lock.tryLock(5, 3, TimeUnit.SECONDS);

            // 락 획득 실패
            if (!acquired) {
                log.warn("입찰 락 획득 실패: clothesId={}, userId={}", clothesId, userId);
                throw new IllegalStateException("입찰 처리 중입니다. 잠시 후 다시 시도해주세요.");
            }

            log.debug("입찰 락 획득 성공: clothesId={}, userId={}", clothesId, userId);

            // 락 획득 성공
            transactionTemplate.executeWithoutResult(status -> placeBidWithLock(clothesId, userId, dto));

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("입찰 처리 중단: clothesId={}, userId={}", clothesId, userId, e);
            throw new IllegalStateException("입찰 처리가 중단되었습니다.");
        } finally {
            // 락 해제
            // isHeldByCurrentThread: 현재 스레드가 락을 보유하고 있는지 확인
            if (lock.isHeldByCurrentThread()) {
                lock.unlock();
                log.debug("입찰 락 해제: clothesId={}", clothesId);
            }
        }
    }

    /**
     * 분산 락 내에서 실행되는 입찰 처리 로직
     * 
     * <동시성 보장>
     * - 이 메서드는 락으로 보호되므로 동시에 한 스레드만 실행
     * - 캐시와 DB의 일관성이 완벽하게 유지됨
     * 
     * @param clothesId 옷 ID
     * @param userId    입찰자 ID
     * @param dto       입찰 요청 DTO
     */
    private void placeBidWithLock(Integer clothesId, Integer userId, BidRequestDto dto) {
        // Redis 캐시로 빠른 검증 (Fail-Fast 전략)
        AuctionCacheDto cachedInfo = auctionCacheService.getCachedAuctionInfo(clothesId);

        // 최소 입찰 단위 (100원) 검증
        if (dto.getBidPrice() % 100 != 0) {
            throw new IllegalArgumentException("입찰 금액은 100원 단위여야 합니다.");
        }

        // 캐시된 정보가 있으면 캐시로 먼저 검증
        if (cachedInfo != null) {
            // 본인 상위 입찰 금지 (Redis 캐시 활용)
            Integer topBidderId = auctionCacheService.getTopBidder(clothesId);
            if (topBidderId != null && topBidderId.equals(userId)) {
                throw new IllegalArgumentException("이미 최고 입찰자입니다.");
            }

            // 최소 입찰 증가액 (현재가 + 100원 이상) 검증
            if (dto.getBidPrice() < cachedInfo.getCurrentBid() + 100) {
                throw new IllegalArgumentException("현재 입찰가보다 최소 100원 이상 높은 가격을 제시해야 합니다.");
            }

            if (cachedInfo.getAuctionEndAt() != null && cachedInfo.getAuctionEndAt().isBefore(LocalDateTime.now())) {
                throw new IllegalArgumentException("경매가 종료되었습니다.");
            }
        }

        // DB에서 최종 검증 및 저장
        SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothesId)
                .orElseThrow(() -> new ResourceNotFoundException("판매 정보를 찾을 수 없습니다."));

        if (!Boolean.TRUE.equals(salesInfo.getIsBidding())) {
            throw new IllegalArgumentException("진행 중인 경매가 아닙니다.");
        }

        if (salesInfo.getAuctionEndAt() != null && salesInfo.getAuctionEndAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("경매가 종료되었습니다.");
        }

        // DB 기준 본인 상위 입찰 금지 (Redis 미스 시 안전장치)
        // 가장 최근 입찰 내역 조회
        Bid latestBid = bidsRepository.findTopBySalesInfoOrderByBidPriceDescBidIdAsc(salesInfo).orElse(null);
        if (latestBid != null && latestBid.getBidder().getUserId().equals(userId)) {
             throw new IllegalArgumentException("이미 최고 입찰자입니다.");
        }

        // DB의 현재 입찰가와 비교 (최종 검증)
        int current = salesInfo.getCurrentBid() != null ? salesInfo.getCurrentBid() : 0;
        
        // 4. 최소 입찰 증가액 최종 검증
        if (dto.getBidPrice() < current + 100) {
            throw new IllegalArgumentException("현재 입찰가보다 최소 100원 이상 높은 가격을 제시해야 합니다.");
        }

        User bidder = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        // 입찰 정보 DB에 저장
        Bid bid = Bid.builder()
                .salesInfo(salesInfo)
                .bidder(bidder)
                .bidPrice(dto.getBidPrice())
                .build();
        bidsRepository.save(bid);

        // 이전 최고 입찰자에게 알림 전송
        if (latestBid != null && !latestBid.getBidder().getUserId().equals(userId)) {
            notificationService.createNotification(
                    latestBid.getBidder().getUserId(),
                    NotificationType.BID_OUTBID,
                    "최고 입찰자 변경 알림",
                    "빼앗긴 최고 입찰이 있습니다!",
                    clothesId
            );
        }

        // SalesInfo 업데이트
        salesInfo.updateBid(dto.getBidPrice());

        // Redis 캐시 업데이트
        auctionCacheService.updateCachedBid(clothesId, dto.getBidPrice());

        // Redis Sorted Set에 입찰자 추가
        // 입찰 순위를 실시간으로 관리
        auctionCacheService.addBidToRanking(clothesId, userId, dto.getBidPrice());
    }

    // 입찰 상세 정보 (페이징 적용)
    @Transactional(readOnly = true)
    public PageResponse<BidDto> getBidHistory(Integer clothesId, Integer userId,
            Pageable pageable) {
        SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothesId)
                .orElseThrow(() -> new ResourceNotFoundException("판매 정보를 찾을 수 없습니다."));

        // 경매 진행 중이 아니면 입찰 내역 조회 불가
        if (!Boolean.TRUE.equals(salesInfo.getIsBidding())) {
            throw new IllegalArgumentException("진행 중인 경매가 아닙니다.");
        }

        // 페이징 조회 및 DTO 변환
        Page<BidDto> bidPage = bidsRepository.findAllBySalesInfo(salesInfo, pageable)
                .map(BidDto::from);

        return PageResponse.of(bidPage);
    }
}