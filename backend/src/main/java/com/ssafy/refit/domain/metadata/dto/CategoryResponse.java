package com.ssafy.refit.domain.metadata.dto;

import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class CategoryResponse {
    private Integer id;
    private String name;
    private List<CategoryResponse> children;

    public static CategoryResponse of(Number id, String name, List<CategoryResponse> children) {
        return CategoryResponse.builder()
                .id(id.intValue())
                .name(name)
                .children(children)
                .build();
    }
}
