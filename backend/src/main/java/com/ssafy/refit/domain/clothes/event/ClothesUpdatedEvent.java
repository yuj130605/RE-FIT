package com.ssafy.refit.domain.clothes.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class ClothesUpdatedEvent {
    private Integer clothesId;
    private Integer price;
    private Boolean isPrivate;
    private String size;
    private String name;
    private String category;
    private String subCategory;
}
