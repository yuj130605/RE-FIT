package com.ssafy.refit.domain.clothes.dto;

import lombok.Getter;

/**
 * 관심 매물 응답 DTO
 */
@Getter
public class WishlistResponse {

    private final Integer wishlistId;
    private final Integer clothesId;
    private final String message;

    public WishlistResponse(Integer wishlistId, Integer clothesId, String message) {
        this.wishlistId = wishlistId;
        this.clothesId = clothesId;
        this.message = message;
    }

    public static WishlistResponse created(Integer wishlistId, Integer clothesId) {
        return new WishlistResponse(wishlistId, clothesId, "관심 매물로 등록되었습니다.");
    }

    public static WishlistResponse deleted(Integer clothesId) {
        return new WishlistResponse(null, clothesId, "관심 매물이 취소되었습니다.");
    }
}
