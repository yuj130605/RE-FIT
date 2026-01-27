package com.ssafy.refit.domain.clothes.dto;

import jakarta.validation.Valid;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class ClothesRegistListRequest {
    @Valid
    private List<ClothesRegistRequest> request;
}