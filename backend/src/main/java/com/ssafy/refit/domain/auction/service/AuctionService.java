package com.ssafy.refit.domain.auction.service;

import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.auction.dto.AuctionAcceptDto;
import com.ssafy.refit.domain.auction.dto.AuctionCacheDto;
import com.ssafy.refit.domain.auction.dto.BidDto;
import com.ssafy.refit.domain.auction.dto.BidRequestDto;
import com.ssafy.refit.domain.auction.dto.PurchaseRequestDto;
import com.ssafy.refit.domain.auction.entity.Bid;
import com.ssafy.refit.domain.auction.repository.BidsRepository;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import com.ssafy.refit.domain.purchase.entity.PurchaseRequest;
import com.ssafy.refit.domain.purchase.repository.PurchaseRequestRepository;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.redisson.api.RLock;
import org.redisson.api.RedissonClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.concurrent.TimeUnit;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuctionService {

    private final ClothesRepository clothesRepository;
    private final UserRepository userRepository;
    private final PurchaseRequestRepository purchaseRequestRepository;
    private final SalesInfoRepository salesInfoRepository;
    private final BidsRepository bidsRepository;

    // Redis 캐싱 서비스
    // 입찰 정보를 Redis에 캐싱하여 빠른 조회 제공
    private final AuctionCacheService auctionCacheService;

    // Redisson 클라이언트 (분산 락)
    // 동시 입찰 시 race condition 방지
    private final RedissonClient redissonClient;

    // 구매 요청
    @Transactional
    public void createPurchaseRequest(Integer clothesId, Integer userId, PurchaseRequestDto dto) {
        Clothes clothes = clothesRepository.findById(clothesId)
                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 옷입니다."));

        // isPrivate=1 이면 요청 불가
        if (Boolean.TRUE.equals(clothes.getIsPrivate())) {
            throw new IllegalArgumentException("비공개 의류에는 구매 요청을 보낼 수 없습니다.");
        }

        // 본인 옷에 요청 불가
        if (clothes.getOwner().getUserId().equals(userId)) {
            throw new IllegalArgumentException("본인의 옷에는 구매 요청을 보낼 수 없습니다.");
        }

        User offerer = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        purchaseRequestRepository.findByClothes_ClothesIdAndOfferer_UserId(clothesId, userId)
                .ifPresent(r -> {
                    throw new IllegalArgumentException("이미 구매 요청을 보냈습니다.");
                });

        PurchaseRequest request = PurchaseRequest.builder()
                .clothes(clothes)
                .offerer(offerer)
                .offerPrice(dto.getOfferPrice())
                .build();

        purchaseRequestRepository.save(request);
    }

    // 구매 요청 수락
    @Transactional
    public void acceptPurchaseRequest(Integer requestId, Integer userId, AuctionAcceptDto dto) {
        PurchaseRequest request = purchaseRequestRepository.findById(Long.valueOf(requestId))
                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 구매 요청입니다."));

        Clothes clothes = request.getClothes();
        if (!clothes.getOwner().getUserId().equals(userId)) {
            throw new ForbiddenException("해당 요청을 수락할 권한이 없습니다.");
        }

        if (dto.isAuction()) {
            SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothes.getClothesId())
                    .orElseGet(() -> SalesInfo.builder()
                            .clothes(clothes)
                            .minimumBid(request.getOfferPrice())
                            .build());

            if (salesInfo.getSalesInfoId() == null) {
                salesInfo = salesInfoRepository.save(salesInfo);
            }

            salesInfo.startAuction(request.getOfferPrice(), dto.getAuctionEndAt());

            Bid firstBid = Bid.builder()
                    .salesInfo(salesInfo)
                    .bidder(request.getOfferer())
                    .bidPrice(request.getOfferPrice())
                    .build();
            bidsRepository.save(firstBid);

            // 경매 시작 시 Redis에 초기 입찰 정보 저장
            auctionCacheService.initializeAuctionCache(
                    clothes.getClothesId(),
                    request.getOfferPrice(),
                    dto.getAuctionEndAt());

            // Redis Sorted Set: 첫 입찰자 순위 등록
            auctionCacheService.addBidToRanking(
                    clothes.getClothesId(),
                    request.getOfferer().getUserId(),
                    request.getOfferPrice());

        } else {
            // 즉시 거래
        }

        // 요청 처리 완료 후 삭제
        purchaseRequestRepository.delete(request);
    }

    // 구매 요청 거절
    @Transactional
    public void rejectPurchaseRequest(Integer requestId, Integer userId) {
        PurchaseRequest request = purchaseRequestRepository.findById(Long.valueOf(requestId))
                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 구매 요청입니다."));

        if (!request.getClothes().getOwner().getUserId().equals(userId)) {
            throw new ForbiddenException("해당 요청을 거절할 권한이 없습니다.");
        }

        purchaseRequestRepository.delete(request);
    }

    // 입찰하기 (분산 락 적용)
    @Transactional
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
            placeBidWithLock(clothesId, userId, dto);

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
        // 명백히 잘못된 입찰(현재가보다 낮음)을 DB 조회 전에 즉시 거부
        // (3단계 분산 락 구현 후에는 캐시만으로 검증 가능)
        AuctionCacheDto cachedInfo = auctionCacheService.getCachedAuctionInfo(clothesId);

        // 캐시된 정보가 있으면 캐시로 먼저 검증
        if (cachedInfo != null) {
            if (dto.getBidPrice() <= cachedInfo.getCurrentBid()) {
                throw new IllegalArgumentException("현재 입찰가보다 높은 가격을 제시해야 합니다.");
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

        // DB의 현재 입찰가와 비교 (최종 검증)
        int current = salesInfo.getCurrentBid() != null ? salesInfo.getCurrentBid() : 0;
        if (dto.getBidPrice() <= current) {
            throw new IllegalArgumentException("현재 입찰가보다 높은 가격을 제시해야 합니다.");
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

        // SalesInfo 업데이트
        salesInfo.updateBid(dto.getBidPrice());

        // Redis 캐시 업데이트
        auctionCacheService.updateCachedBid(clothesId, dto.getBidPrice());

        // Redis Sorted Set에 입찰자 추가
        // 입찰 순위를 실시간으로 관리
        auctionCacheService.addBidToRanking(clothesId, userId, dto.getBidPrice());
    }

    // 입찰 상세 정보
    @Transactional(readOnly = true)
    public List<BidDto> getBidHistory(Integer clothesId) {
        SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothesId)
                .orElseThrow(() -> new ResourceNotFoundException("판매 정보를 찾을 수 없습니다."));

        // 생성 일시 내림차순 조회
        return bidsRepository.findAllBySalesInfoOrderByCreatedAtDesc(salesInfo).stream()
                .map(BidDto::from)
                .toList();
    }
}