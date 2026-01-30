package com.ssafy.refit.domain.clothes.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.PastOrPresent;
import lombok.*;

import jakarta.validation.constraints.NotNull;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ClothesRegistRequest {

    // 필수 정보
    @NotNull(message = "카테고리는 필수입니다.")
    private Short categoryId;

    @NotNull(message = "이미지는 필수입니다.")
    @Schema(type = "string", format = "binary", description = "의류 이미지 파일")
    private MultipartFile image;

    // 선택 정보 (Clothes)
    private String productName;
    private Integer purchasedPrice;
    private List<Integer> styleId;

    @DateTimeFormat(pattern = "yyyy-MM-dd")
    @PastOrPresent(message = "구매 일자는 현재 또는 과거 날짜여야 합니다.")
    private LocalDate purchasedAt;

    private String size;

    @JsonProperty("is_private")
    private Integer isPrivate; // 공개 : 0, 비공개 : 1

    @Builder
    public ClothesRegistRequest(Short categoryId, String productName, Integer purchasedPrice,
            List<Integer> styleId, LocalDate purchasedAt, String size, Integer isPrivate) {
        this.categoryId = categoryId;
        this.productName = productName;
        this.purchasedPrice = purchasedPrice;
        this.styleId = styleId;
        this.purchasedAt = purchasedAt;
        this.size = size;
        this.isPrivate = isPrivate;
    }

    public void setIs_private(Integer isPrivate) {
        this.isPrivate = isPrivate;
    }
}