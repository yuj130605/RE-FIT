package com.ssafy.refit.domain.clothes.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ClothesUpdateRequest {

    @NotNull(message = "옷 ID는 필수입니다.")
    private Integer clothesId;

    @NotNull(message = "카테고리는 필수입니다.")
    private Short categoryId;

    @NotNull(message = "이미지는 필수입니다.")
    private String imageUrl;

    private String productName;
    private Integer purchasePrice;
    private List<Integer> styleId;
    private LocalDateTime purchasedAt;
    private String size;

    @JsonProperty("is_private")
    private Integer isPrivate;
}
