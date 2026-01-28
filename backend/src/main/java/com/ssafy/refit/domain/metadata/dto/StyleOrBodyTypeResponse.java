package com.ssafy.refit.domain.metadata.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class StyleOrBodyTypeResponse {
    private Integer id;
    private String name;

    // 모든 Number 타입(Short, Integer, Long 등)을 처리
    public static StyleOrBodyTypeResponse of(Number id, String name) {
        return StyleOrBodyTypeResponse.builder()
                .id(id.intValue())
                .name(name)
                .build();
    }
}
