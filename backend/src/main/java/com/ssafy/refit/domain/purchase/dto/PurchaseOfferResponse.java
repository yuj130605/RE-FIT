package com.ssafy.refit.domain.purchase.dto;

import com.ssafy.refit.domain.purchase.entity.PurchaseRequest;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 구매 요청 응답 DTO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOfferResponse {

    /**
     * 구매 요청 ID
     */
    private Long requestId;

    /**
     * 제안자 ID
     */
    private Integer offererId;

    /**
     * 제안자 닉네임
     */
    private String offererNickname;

    /**
     * 제안 가격
     */
    private Integer offerPrice;

    /**
     * 의류 ID
     */
    private Integer clothesId;

    /**
     * 의류 이미지 URL
     */
    private String clothesImageUrl;

    /**
     * 요청 받은 사용자(의류 소유자) 닉네임
     */
    private String receiverNickname;

    /**
     * 엔티티를 DTO로 변환
     */
    public static PurchaseOfferResponse from(PurchaseRequest request) {
        return PurchaseOfferResponse.builder()
                .requestId(request.getRequestId())
                .offererId(request.getOfferer().getUserId())
                .offererNickname(request.getOfferer().getNickname())
                .offerPrice(request.getOfferPrice())
                .clothesId(request.getClothes().getClothesId())
                .clothesImageUrl(request.getClothes().getImageUrl())
                .receiverNickname(request.getClothes().getOwner().getNickname())
                .build();
    }
}
