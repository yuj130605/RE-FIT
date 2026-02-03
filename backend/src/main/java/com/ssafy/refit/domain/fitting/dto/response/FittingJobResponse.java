package com.ssafy.refit.domain.fitting.dto.response;

import com.ssafy.refit.domain.fitting.entity.FittingJob;
import com.ssafy.refit.domain.fitting.entity.FittingJobStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 피팅 작업 상태 응답 DTO
 */
@Getter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class FittingJobResponse {

    private Long jobId;
    private FittingJobStatus status;
    private String resultImageUrl;
    private String errorMessage;
    private List<FittingJobClothesResponse> clothes;

    /**
     * 엔티티에서 DTO로 변환
     */
    public static FittingJobResponse from(FittingJob job) {
        List<FittingJobClothesResponse> clothesList = job.getClothesList() != null
                ? job.getClothesList().stream()
                        .map(FittingJobClothesResponse::from)
                        .collect(Collectors.toList())
                : Collections.emptyList();

        return FittingJobResponse.builder()
                .jobId(job.getId())
                .status(job.getStatus())
                .resultImageUrl(job.getResultUrl())
                .errorMessage(job.getErrorMessage())
                .clothes(clothesList)
                .build();
    }

    /**
     * 작업 생성 직후 응답 (jobId만 포함)
     */
    public static FittingJobResponse created(Long jobId) {
        return FittingJobResponse.builder()
                .jobId(jobId)
                .status(FittingJobStatus.PENDING)
                .clothes(Collections.emptyList())
                .build();
    }
}
