package com.ssafy.refit.domain.auction.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.ssafy.refit.domain.auction.entity.Bid;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * 입찰 정보 응답 DTO
 * 입찰 히스토리 조회 시 사용
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BidDto {

    /**
     * 입찰 ID
     */
    private Long bidId;

    /**
     * 입찰자 닉네임
     */
    private String bidderNickname;

    /**
     * 입찰 가격
     */
    private Integer bidPrice;

    /**
     * 입찰 시각
     */
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    /**
     * Bid 엔티티를 BidDto로 변환
     *
     * @param bid Bid 엔티티
     * @return BidDto
     */
    public static BidDto from(Bid bid) {
        return BidDto.builder()
                .bidId(bid.getBidId())
                .bidderNickname(bid.getBidder().getNickname())
                .bidPrice(bid.getBidPrice())
                .createdAt(bid.getCreatedAt())
                .build();
    }
}
