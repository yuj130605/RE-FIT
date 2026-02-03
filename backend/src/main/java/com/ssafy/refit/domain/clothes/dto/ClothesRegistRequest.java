package com.ssafy.refit.domain.clothes.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import lombok.*;

import jakarta.validation.constraints.NotNull;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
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

    @Min(value = 0, message = "구매 가격은 0원 이상이어야 합니다.")
    @Max(value = 2100000000, message = "구매 가격은 21억 원 이하여야 합니다.")
    private Integer purchasedPrice;
    private List<Integer> styleId;
    @Size(max = 30, message = "사이즈는 30자 이하여야 합니다.")
    private String size;

    @DateTimeFormat(pattern = "yyyy-MM-dd")
    @PastOrPresent(message = "구매 일자는 현재 또는 과거 날짜여야 합니다.")
    private LocalDate purchasedAt;

    // 판매 정보 (SalesInfo) - 선택
    @Min(value = 0, message = "판매 희망 가격은 0원 이상이어야 합니다.")
    @Max(value = 2100000000, message = "판매 희망 가격은 21억 원 이하여야 합니다.")
    private Integer price; // 판매 희망 가격
    @Size(max = 1000, message = "설명은 1000자 이하여야 합니다.")
    private String description; // 판매 설명

    private Boolean isPrivate; // 공개 : false, 비공개 : true

}