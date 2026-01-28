package com.ssafy.refit.domain.purchase.service;

import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.auction.entity.Bid;
import com.ssafy.refit.domain.auction.repository.BidsRepository;
import com.ssafy.refit.domain.auction.service.AuctionCacheService;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import com.ssafy.refit.domain.purchase.dto.PurchaseRequestAcceptDto;
import com.ssafy.refit.domain.purchase.dto.PurchaseRequestCreateDto;
import com.ssafy.refit.domain.purchase.dto.PurchaseRequestDto;
import com.ssafy.refit.domain.purchase.dto.ReceivedPurchaseRequestsDto;
import com.ssafy.refit.domain.purchase.entity.PurchaseRequest;
import com.ssafy.refit.domain.purchase.repository.PurchaseRequestRepository;
import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.repository.TradeRepository;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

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

        /**
         * 구매 요청 생성
         */
        @Transactional
        public void createPurchaseRequest(Integer clothesId, Integer userId, PurchaseRequestCreateDto dto) {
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
        }

        /**
         * 의류 소유자가 받은 구매 요청 목록 조회
         */
        public ReceivedPurchaseRequestsDto getReceivedRequests(Integer clothesId, Integer userId) {
                // 의류 존재 여부 확인
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("해당 의류를 찾을 수 없습니다."));

                // 의류 소유자 권한 확인
                if (!clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 의류의 소유자만 구매 요청을 조회할 수 있습니다.");
                }

                // 모든 구매 요청 목록 조회
                List<PurchaseRequest> requests = purchaseRequestRepository
                                .findByClothes_ClothesId(clothesId);

                // DTO 변환
                List<PurchaseRequestDto> requestDtos = requests.stream()
                                .map(PurchaseRequestDto::from)
                                .collect(Collectors.toList());

                // 응답 생성
                return ReceivedPurchaseRequestsDto.builder()
                                .clothesId(clothesId)
                                .productName(clothes.getProductName())
                                .imageUrl(clothes.getImageUrl())
                                .requests(requestDtos)
                                .totalCount(requestDtos.size())
                                .build();
        }

        /**
         * 구매 요청 수락 (경매 시작)
         */
        @Transactional
        public void acceptPurchaseRequestAsAuction(Long requestId, Integer userId, PurchaseRequestAcceptDto dto) {
                PurchaseRequest request = purchaseRequestRepository.findById(requestId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 구매 요청입니다."));

                Clothes clothes = request.getClothes();

                // 의류 소유자 권한 확인
                if (!clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 요청을 수락할 권한이 없습니다.");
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

                salesInfo.startAuction(request.getOfferPrice(), dto.getAuctionEndAt());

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
                                dto.getAuctionEndAt());

                // Redis Sorted Set: 첫 입찰자 순위 등록
                auctionCacheService.addBidToRanking(
                                clothes.getClothesId(),
                                request.getOfferer().getUserId(),
                                request.getOfferPrice());

                log.info("구매 요청 수락 (경매 시작): requestId={}, clothesId={}, auctionEndAt={}",
                                requestId, clothes.getClothesId(), dto.getAuctionEndAt());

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

                // Trade 생성 (즉시 거래)
                Trade trade = Trade.builder()
                                .seller(clothes.getOwner())
                                .buyer(request.getOfferer())
                                .price(request.getOfferPrice())
                                .imageUrl(clothes.getImageUrl())
                                .productName(clothes.getProductName())
                                .size(clothes.getSize())
                                .build();

                tradeRepository.save(trade);
                log.info("구매 요청 수락 (즉시 거래): requestId={}, clothesId={}, tradeId={}",
                                requestId, clothes.getClothesId(), trade.getTradeId());

                // 모든 구매 요청 삭제
                List<PurchaseRequest> allRequests = purchaseRequestRepository
                                .findByClothes_ClothesId(clothes.getClothesId());
                purchaseRequestRepository.deleteAll(allRequests);
                log.info("구매 요청 {} 개 삭제", allRequests.size());
        }

        /**
         * 구매 요청 거절
         */
        @Transactional
        public void rejectPurchaseRequest(Long requestId, Integer userId) {
                PurchaseRequest request = purchaseRequestRepository.findById(requestId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 구매 요청입니다."));

                // 의류 소유자 권한 확인
                if (!request.getClothes().getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 요청을 거절할 권한이 없습니다.");
                }

                // 요청 삭제
                purchaseRequestRepository.delete(request);

                log.info("구매 요청 거절: requestId={}", requestId);
        }

        /**
         * 구매 요청 취소 (요청자가 취소)
         *
         * @param requestId 구매 요청 ID
         * @param userId    인증된 사용자 ID (요청자)
         */
        @Transactional
        public void cancelPurchaseRequest(Long requestId, Integer userId) {
                PurchaseRequest request = purchaseRequestRepository.findById(requestId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 구매 요청입니다."));

                // 요청자 본인 확인
                if (!request.getOfferer().getUserId().equals(userId)) {
                        throw new ForbiddenException("본인이 보낸 요청만 취소할 수 있습니다.");
                }

                // 요청 삭제
                purchaseRequestRepository.delete(request);

                log.info("구매 요청 취소: requestId={}, userId={}", requestId, userId);
        }
}
