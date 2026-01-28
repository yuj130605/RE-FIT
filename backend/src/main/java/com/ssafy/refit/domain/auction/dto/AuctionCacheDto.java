package com.ssafy.refit.domain.auction.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Redis에 저장될 경매 캐시 정보 DTO
 * 
 * 이 클래스는 Redis에 저장되는 입찰 정보를 담습니다.
 * DB 조회 없이 빠르게 현재 입찰 상태를 확인할 수 있습니다.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuctionCacheDto {

    /**
     * 현재 최고 입찰가
     */
    private Integer currentBid;

    /**
     * 총 입찰 횟수
     */
    private Integer bidCount;

    /**
     * 마지막 업데이트 시각
     * 캐시가 언제 마지막으로 갱신되었는지 추적
     */
    private LocalDateTime lastUpdatedAt;

    /**
     * 경매 종료 시각
     */
    private LocalDateTime auctionEndAt;
}