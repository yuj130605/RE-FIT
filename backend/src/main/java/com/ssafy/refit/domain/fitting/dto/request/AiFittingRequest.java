package com.ssafy.refit.domain.fitting.dto.request;

import com.ssafy.refit.domain.fitting.dto.clothingItem;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@AllArgsConstructor
@NoArgsConstructor
public class AiFittingRequest {

    private String avatarImgUrl;
    private List<clothingItem> clothingItems;

}
