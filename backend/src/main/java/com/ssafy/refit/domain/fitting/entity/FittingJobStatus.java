package com.ssafy.refit.domain.fitting.entity;

/**
 * 피팅 작업 상태
 */
public enum FittingJobStatus {
    PENDING, // 대기 중
    PROCESSING, // 처리 중
    COMPLETED, // 완료
    FAILED // 실패
}
