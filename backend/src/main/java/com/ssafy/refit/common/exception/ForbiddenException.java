package com.ssafy.refit.common.exception;

/**
 * 권한이 없을 때 발생하는 예외
 * 로그인은 했지만 특정 리소스에 대한 접근 권한이 없을 때 사용
 */
public class ForbiddenException extends RuntimeException {
    
    public ForbiddenException(String message) {
        super(message);
    }
    
    public ForbiddenException(String message, Throwable cause) {
        super(message, cause);
    }
}
