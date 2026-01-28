package com.ssafy.refit.domain.clothes.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class ClothesAddImageRequest {

    @NotNull
    private Integer clothesId;

    @NotNull
    private List<MultipartFile> images;
}