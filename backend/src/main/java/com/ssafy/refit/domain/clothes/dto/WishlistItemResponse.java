package com.ssafy.refit.domain.clothes.dto;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;



@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class WishlistItemResponse {

    private Integer wishlistId;
    private Integer clothesId;
    private String imageUrl;

    @Builder
    public WishlistItemResponse(Integer wishlistId, Integer clothesId, String imageUrl) {
        this.wishlistId = wishlistId;
        this.clothesId = clothesId;
        this.imageUrl = imageUrl;
    }
}
