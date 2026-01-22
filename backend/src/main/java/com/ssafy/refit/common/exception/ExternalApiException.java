package com.ssafy.refit.common.exception;

/**
 * 외부 API 호출 실패 예외
 * 추론 서버 등 외부 서비스 통신 실패 시 사용
 */
public class ExternalApiException extends RuntimeException {
    
    public ExternalApiException(String message) {
        super(message);
    }
    
    public ExternalApiException(String message, Throwable cause) {
        super(message, cause);
    }
}
