package com.ssafy.refit.domain.auction.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Sorted Set에 저장될 입찰자 정보 DTO
 * 
 * Sorted Set에서 조회한 입찰자 정보를 담습니다.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BidRankDto {

    /**
     * 사용자 ID
     */
    private Integer userId;

    /**
     * 사용자 닉네임
     */
    private String nickname;

    /**
     * 입찰가
     */
    private Integer bidPrice;

    /**
     * 입찰 시각
     */
    private LocalDateTime bidAt;

    /**
     * 순위 (1위, 2위, ...)
     */
    private Integer rank;
}