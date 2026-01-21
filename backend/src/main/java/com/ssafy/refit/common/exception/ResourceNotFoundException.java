package com.ssafy.refit.common.exception;

/**
 * 리소스를 찾을 수 없을 때 발생하는 예외
 * 사용자, 게시글, 상품 등 DB 조회 결과가 없을 때 사용
 */
public class ResourceNotFoundException extends RuntimeException {
    
    public ResourceNotFoundException(String message) {
        super(message);
    }
    
    public ResourceNotFoundException(String message, Throwable cause) {
        super(message, cause);
    }
}
