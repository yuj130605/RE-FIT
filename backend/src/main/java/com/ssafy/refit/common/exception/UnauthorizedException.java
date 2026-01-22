package com.ssafy.refit.common.exception;

/**
 * 인증에 실패했을 때 발생하는 예외
 * 로그인이 필요한데 하지 않았거나, JWT 토큰이 없거나 만료되었을 때 사용
 */
public class UnauthorizedException extends RuntimeException {
    
    public UnauthorizedException(String message) {
        super(message);
    }
    
    public UnauthorizedException(String message, Throwable cause) {
        super(message, cause);
    }
}
