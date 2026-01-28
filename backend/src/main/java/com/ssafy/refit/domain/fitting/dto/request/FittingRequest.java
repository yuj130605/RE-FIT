package com.ssafy.refit.domain.fitting.dto.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;


@Getter
@AllArgsConstructor
@NoArgsConstructor
public class FittingRequest {

    private List<Integer> clothesIds;

}
