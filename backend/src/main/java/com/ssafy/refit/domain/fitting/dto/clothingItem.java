package com.ssafy.refit.domain.fitting.dto;

import com.ssafy.refit.domain.common.entity.Category;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@AllArgsConstructor
@NoArgsConstructor
public class clothingItem {
    private String category;
    private String imageUrl;
}
