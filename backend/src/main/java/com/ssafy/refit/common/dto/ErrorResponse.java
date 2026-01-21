package com.ssafy.refit.common.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
/**
 * 공통 에러 응답 DTO
 */
public class ErrorResponse {
    private LocalDateTime timestamp; // 에러 발생 시각
    private int status; // HTTP 상태 코드
    private String error; // 에러 타입
    private String message; // 에러 메시지
    private String path; // 에러가 발생한 요청
    
    /**
     * ErrorResponse 생성
     * @param status HTTP 상태 코드
     * @param error 에러 타입
     * @param message 에러 메시지
     * @param path 요청 경로
     */
    public static ErrorResponse of(int status, String error, String message, String path) {
        return ErrorResponse.builder()
                .timestamp(LocalDateTime.now())
                .status(status)
                .error(error)
                .message(message)
                .path(path)
                .build();
    }
}
