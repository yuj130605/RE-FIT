package com.ssafy.refit.domain.clothes.entity;

/**
 * AI 분석 상태
 */
public enum AnalysisStatus {
    PENDING, // 분석 대기
    PROCESSING, // 분석 중
    COMPLETED, // 분석 완료
    FAILED // 분석 실패
}
