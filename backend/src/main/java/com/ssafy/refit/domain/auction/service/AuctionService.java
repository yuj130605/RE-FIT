package com.ssafy.refit.domain.auction.service;

import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.auction.dto.AuctionAcceptDto;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuctionService {

    private final ClothesRepository clothesRepository;
    private final UserRepository userRepository;
    private final PurchaseRequestRepository purchaseRequestRepository;
    private final SalesInfoRepository salesInfoRepository;
    private final BidsRepository bidsRepository;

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

        // 이미 요청했는지 확인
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
            // 경매 시작
            // 기존 SalesInfo 조회 또는 생성
            SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothes.getClothesId())
                    .orElseGet(() -> SalesInfo.builder()
                            .clothes(clothes)
                            .price(request.getOfferPrice())
                            .build());

            // DB에 없으면 저장하여 ID 생성
            if (salesInfo.getSalesInfoId() == null) {
                salesInfo = salesInfoRepository.save(salesInfo);
            }

            // startAuction 호출 (count=1, currentBid=offerPrice)
            salesInfo.startAuction(request.getOfferPrice(), dto.getAuctionEndAt());

            Bid firstBid = Bid.builder()
                    .salesInfo(salesInfo)
                    .bidder(request.getOfferer())
                    .bidPrice(request.getOfferPrice())
                    .build();
            bidsRepository.save(firstBid);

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

    // 입찰하기
    @Transactional
    public void placeBid(Integer clothesId, Integer userId, BidRequestDto dto) {
        SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothesId)
                .orElseThrow(() -> new ResourceNotFoundException("판매 정보를 찾을 수 없습니다."));

        if (!Boolean.TRUE.equals(salesInfo.getIsBidding())) {
            throw new IllegalArgumentException("진행 중인 경매가 아닙니다.");
        }

        if (salesInfo.getAuctionEndAt() != null && salesInfo.getAuctionEndAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("경매가 종료되었습니다.");
        }

        // 현재 입찰가보다 높아야 함
        int current = salesInfo.getCurrentBid() != null ? salesInfo.getCurrentBid() : 0;
        if (dto.getBidPrice() <= current) {
            throw new IllegalArgumentException("현재 입찰가보다 높은 가격을 제시해야 합니다.");
        }

        User bidder = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        Bid bid = Bid.builder()
                .salesInfo(salesInfo)
                .bidder(bidder)
                .bidPrice(dto.getBidPrice())
                .build();

        bidsRepository.save(bid);

        // SalesInfo 업데이트 (currentBid, bidCount++)
        salesInfo.updateBid(dto.getBidPrice());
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