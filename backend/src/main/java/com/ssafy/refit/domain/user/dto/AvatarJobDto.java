package com.ssafy.refit.domain.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AvatarJobDto {
    private String jobId; // 고유 작업 ID
    private Integer userId; // 요청 유저 ID
    private int realismLevel; // 사실성 레벨
    private String imageKey; // Redis에 저장된 이미지 키 (privacy 보호를 위해 이미지 자체는 분리)
    private long timestamp; // 요청 시간
}
