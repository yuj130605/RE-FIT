package com.ssafy.refit.domain.clothes.dto;

import io.swagger.v3.oas.annotations.media.Schema;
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
    @Schema(type = "array", description = "추가 이미지 파일 목록")
    private List<MultipartFile> images;
}