package com.ssafy.refit.domain.purchase.service;

import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.auction.entity.Bid;
import com.ssafy.refit.domain.auction.repository.BidsRepository;
import com.ssafy.refit.domain.auction.service.AuctionCacheService;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import com.ssafy.refit.domain.notification.entity.NotificationType;
import com.ssafy.refit.domain.notification.service.NotificationService;
import com.ssafy.refit.domain.purchase.dto.PurchaseOfferAcceptRequest;
import com.ssafy.refit.domain.purchase.dto.PurchaseOfferCreateRequest;
import com.ssafy.refit.domain.purchase.dto.PurchaseOfferResponse;
import com.ssafy.refit.domain.purchase.entity.PurchaseRequest;
import com.ssafy.refit.domain.purchase.repository.PurchaseRequestRepository;
import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import com.ssafy.refit.domain.trade.repository.TradeRepository;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 구매 요청 서비스 클래스
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PurchaseRequestService {

        private final ClothesRepository clothesRepository;
        private final UserRepository userRepository;
        private final PurchaseRequestRepository purchaseRequestRepository;
        private final SalesInfoRepository salesInfoRepository;
        private final BidsRepository bidsRepository;
        private final AuctionCacheService auctionCacheService;
        private final TradeRepository tradeRepository;
        private final NotificationService notificationService;

        /**
         * 구매 요청 생성
         */
        @Transactional
        public void createPurchaseRequest(Integer clothesId, Integer userId, PurchaseOfferCreateRequest dto) {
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

                // 이미 요청을 보냈는지 확인
                purchaseRequestRepository.findByClothes_ClothesIdAndOfferer_UserId(clothesId, userId)
                                .ifPresent(r -> {
                                        throw new IllegalArgumentException("이미 구매 요청을 보냈습니다.");
                                });

                // 거래 진행 중 여부 확인
                if (validateNoActiveTrade(clothesId)) {
                        throw new IllegalStateException("거래가 진행 중인 의류는 구매 요청을 보낼 수 없습니다.");
                }

                // 해당 의류가 이미 경매 진행 중인지 확인
                salesInfoRepository.findByClothes_ClothesId(clothesId)
                                .ifPresent(salesInfo -> {
                                        if (Boolean.TRUE.equals(salesInfo.getIsBidding())) {
                                                throw new IllegalStateException("이 의류는 현재 경매가 진행 중입니다.");
                                        }
                                });

                PurchaseRequest request = PurchaseRequest.builder()
                                .clothes(clothes)
                                .offerer(offerer)
                                .offerPrice(dto.getOfferPrice())
                                .build();

                purchaseRequestRepository.save(request);
                log.info("구매 요청 생성 완료: clothesId={}, userId={}, offerPrice={}", clothesId, userId, dto.getOfferPrice());

                // 판매자에게 알림 전송
                notificationService.createNotification(
                                clothes.getOwner().getUserId(),
                                NotificationType.PURCHASE_OFFER,
                                "구매 제안 알림",
                                offerer.getNickname() + "님이 " + "구매 제안을 보냈습니다.",
                                clothesId);
        }

        /**
         * 의류 소유자가 받은 구매 요청 목록 조회
         */
        public PageResponse<PurchaseOfferResponse> getReceivedRequestsByClothes(Integer clothesId,
                        Integer userId, Pageable pageable) {
                // 의류 존재 여부 확인
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("해당 의류를 찾을 수 없습니다."));

                // 의류 소유자 권한 확인
                if (!clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 의류의 소유자만 구매 요청을 조회할 수 있습니다.");
                }

                // 구매 요청 목록 조회 (페이징)
                Page<PurchaseRequest> requestPage = purchaseRequestRepository
                                .findByClothes_ClothesId(clothesId, pageable);

                // DTO 변환 및 PageResponse 생성
                Page<PurchaseOfferResponse> dtoPage = requestPage
                                .map(PurchaseOfferResponse::from);

                return PageResponse.of(dtoPage);
        }

        /**
         * 사용자가 받은 모든 구매 요청 목록 조회 (내 의류 전체)
         */
        public PageResponse<PurchaseOfferResponse> getReceivedRequestsByUser(Integer userId, Pageable pageable) {
                // 구매 요청 목록 조회 (페이징)
                Page<PurchaseRequest> requestPage = purchaseRequestRepository
                                .findByClothes_Owner_UserId(userId, pageable);

                // DTO 변환 및 PageResponse 생성
                Page<PurchaseOfferResponse> dtoPage = requestPage
                                .map(PurchaseOfferResponse::from);

                return PageResponse.of(dtoPage);
        }

        /**
         * 사용자가 보낸 모든 구매 요청 목록 조회
         */
        public PageResponse<PurchaseOfferResponse> getSentRequests(Integer userId, Pageable pageable) {
                // 구매 요청 목록 조회 (페이징)
                Page<PurchaseRequest> requestPage = purchaseRequestRepository
                                .findByOfferer_UserId(userId, pageable);

                // DTO 변환 및 PageResponse 생성
                Page<PurchaseOfferResponse> dtoPage = requestPage
                                .map(PurchaseOfferResponse::from);

                return PageResponse.of(dtoPage);
        }

        /**
         * 구매 요청 수락 (경매 시작)
         */
        @Transactional
        public void acceptPurchaseRequestAsAuction(Long requestId, Integer userId, PurchaseOfferAcceptRequest dto) {
                PurchaseRequest request = purchaseRequestRepository.findById(requestId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 구매 요청입니다."));

                Clothes clothes = request.getClothes();

                // 의류 소유자 권한 확인
                if (!clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 요청을 수락할 권한이 없습니다.");
                }

                if (validateNoActiveTrade(clothes.getClothesId())) {
                        throw new IllegalStateException("거래가 진행 중인 의류는 구매 요청을 수락할 수 없습니다.");
                }

                // 경매 시작
                SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothes.getClothesId())
                                .orElseGet(() -> SalesInfo.builder()
                                                .clothes(clothes)
                                                .minimumBid(request.getOfferPrice())
                                                .build());

                if (salesInfo.getSalesInfoId() == null) {
                        salesInfo = salesInfoRepository.save(salesInfo);
                }

                // 분 단위 절삭 (초 = 0, 나노초 = 0)
                LocalDateTime finalAuctionEndAt = dto.getAuctionEndAt() != null
                                ? dto.getAuctionEndAt().withSecond(0).withNano(0)
                                : null;

                salesInfo.startAuction(request.getOfferPrice(), finalAuctionEndAt);

                // 첫 번째 입찰 생성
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
                                finalAuctionEndAt);

                // Redis Sorted Set: 첫 입찰자 순위 등록
                auctionCacheService.addBidToRanking(
                                clothes.getClothesId(),
                                request.getOfferer().getUserId(),
                                request.getOfferPrice());

                log.info("구매 요청 수락 (경매 시작): requestId={}, clothesId={}, auctionEndAt={}",
                                requestId, clothes.getClothesId(), finalAuctionEndAt);

                // 모든 구매 요청 삭제
                List<PurchaseRequest> allRequests = purchaseRequestRepository
                                .findByClothes_ClothesId(clothes.getClothesId());
                purchaseRequestRepository.deleteAll(allRequests);
                log.info("구매 요청 {} 개 삭제", allRequests.size());
        }

        /**
         * 구매 요청 수락 (즉시 거래)
         */
        @Transactional
        public void acceptPurchaseRequestAsFixed(Long requestId, Integer userId) {
                PurchaseRequest request = purchaseRequestRepository.findById(requestId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 구매 요청입니다."));

                Clothes clothes = request.getClothes();

                // 의류 소유자 권한 확인
                if (!clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 요청을 수락할 권한이 없습니다.");
                }

                if (validateNoActiveTrade(clothes.getClothesId())) {
                        throw new IllegalStateException("거래가 진행 중인 의류는 구매 요청을 수락할 수 없습니다.");
                }

                // Trade 생성 (즉시 거래)
                Trade trade = Trade.builder()
                                .seller(clothes.getOwner())
                                .buyer(request.getOfferer())
                                .price(request.getOfferPrice())
                                .clothesId(clothes.getClothesId())
                                .imageUrl(clothes.getImageUrl())
                                .productName(clothes.getProductName())
                                .size(clothes.getSize())
                                .build();

                tradeRepository.save(trade);
                log.info("구매 요청 수락 (즉시 거래): requestId={}, clothesId={}, tradeId={}",
                                requestId, clothes.getClothesId(), trade.getTradeId());

                // 구매자에게 거래 성립 알림 전송
                notificationService.createNotification(
                                request.getOfferer().getUserId(),
                                NotificationType.TRADE_SELLER_CONFIRMED,
                                "구매 요청 수락 알림",
                                "판매자가 수락한 요청이 있습니다.",
                                (Integer) null);

                // 모든 구매 요청 삭제
                List<PurchaseRequest> allRequests = purchaseRequestRepository
                                .findByClothes_ClothesId(clothes.getClothesId());
                purchaseRequestRepository.deleteAll(allRequests);
                log.info("구매 요청 {} 개 삭제", allRequests.size());
        }

        /**
         * 구매 요청 삭제
         * 의류 소유자 또는 요청자가 삭제 가능
         *
         * @param requestId 구매 요청 ID
         * @param userId    인증된 사용자 ID
         */
        @Transactional
        public void deletePurchaseRequest(Long requestId, Integer userId) {
                PurchaseRequest request = purchaseRequestRepository.findById(requestId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 구매 요청입니다."));

                Integer ownerId = request.getClothes().getOwner().getUserId();
                Integer offererId = request.getOfferer().getUserId();

                // 의류 소유자 또는 요청자만 삭제 가능
                if (!ownerId.equals(userId) && !offererId.equals(userId)) {
                        throw new ForbiddenException("해당 구매 요청을 삭제할 권한이 없습니다.");
                }

                // 요청 삭제
                purchaseRequestRepository.delete(request);

                // 알림 전송
                boolean isCancelledByOfferer = offererId.equals(userId);
                if (isCancelledByOfferer) {
                        // 요청자(구매자)가 취소한 경우 → 판매자에게 알림
                        notificationService.createNotification(
                                ownerId,
                                NotificationType.PURCHASE_REQUEST_CANCELLED,
                                "구매요청이 취소되었습니다",
                                String.format("%s님의 구매요청이 취소되었습니다.", request.getOfferer().getNickname()),
                                request.getClothes().getClothesId()
                        );
                } else {
                        // 소유자(판매자)가 거절한 경우 → 구매자에게 알림
                        notificationService.createNotification(
                                offererId,
                                NotificationType.PURCHASE_REQUEST_REJECTED,
                                "구매요청이 거절되었습니다",
                                String.format("%s님이 구매요청을 거절했습니다.", request.getClothes().getOwner().getNickname()),
                                request.getClothes().getClothesId()
                        );
                }

                String role = ownerId.equals(userId) ? "소유자" : "요청자";
                log.info("구매 요청 삭제: requestId={}, userId={}, role={}, notified=true", 
                        requestId, userId, role);
        }

        private boolean validateNoActiveTrade(Integer clothesId) {
                return tradeRepository.existsByClothesIdAndStatus(clothesId, TradeStatus.TRADING);
        }
}
