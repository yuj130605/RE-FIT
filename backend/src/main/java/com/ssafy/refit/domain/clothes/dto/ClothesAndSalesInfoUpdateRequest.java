package com.ssafy.refit.domain.clothes.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

/**
 * 의류 정보 + 판매 정보 통합 수정 요청 DTO
 */
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ClothesAndSalesInfoUpdateRequest {

    // ========== 의류 기본 정보 ==========
    private Short categoryId;

    @Schema(type = "string", format = "binary", description = "의류 이미지 파일")
    private MultipartFile image;

    private String productName;
    private List<Integer> styleId;

    @Min(value = 0, message = "구매 가격은 0원 이상이어야 합니다.")
    @Max(value = 2100000000, message = "구매 가격은 21억 원 이하여야 합니다.")
    private Integer purchasePrice;

    @DateTimeFormat(pattern = "yyyy-MM-dd")
    @PastOrPresent(message = "구매 일자는 현재 또는 과거 날짜여야 합니다.")
    private LocalDate purchasedAt;

    @Size(max = 30, message = "사이즈는 30자 이하여야 합니다.")
    private String size;

    // ========== 판매 정보 ==========
    @Min(value = 0, message = "판매 가격은 0원 이상이어야 합니다.")
    @Max(value = 2100000000, message = "판매 가격은 21억 원 이하여야 합니다.")
    private Integer salesPrice;  // 판매희망 가격

    @Size(max = 1000, message = "설명은 1000자 이하여야 합니다.")
    private String salesDescription;  // 판매 설명
}
