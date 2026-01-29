package com.ssafy.refit.domain.clothes.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;

import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ClothesUpdateRequest {

    private Short categoryId;

    @Schema(type = "string", format = "binary", description = "의류 이미지 파일")
    private MultipartFile image;

    private String productName;
    private List<Integer> styleId;
    private Integer purchasePrice;
    private LocalDateTime purchasedAt;
    private String size;
}
