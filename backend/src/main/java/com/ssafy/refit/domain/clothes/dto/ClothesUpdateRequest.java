package com.ssafy.refit.domain.clothes.dto;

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

    private MultipartFile image;

    private String productName;
    private List<Integer> styleId;
    private Integer purchasePrice;
    private LocalDateTime purchasedAt;
    private String size;
}
