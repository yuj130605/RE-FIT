package com.ssafy.refit.common.handler;

import com.ssafy.refit.common.dto.ErrorResponse;
import com.ssafy.refit.common.exception.ExternalApiException;
import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.common.exception.UnauthorizedException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.Authentication;

import lombok.extern.slf4j.Slf4j;

import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

        // 잘못된 요청 파라미터 에러
        // 클라이언트 요청 검증 실패
        @ExceptionHandler(IllegalArgumentException.class)
        public ResponseEntity<ErrorResponse> handleIllegalArgumentException(
                        IllegalArgumentException ex,
                        HttpServletRequest request) {
                log.warn("[User: {}] Request Validation Failed: {}", getCurrentUserId(), ex.getMessage());

                ErrorResponse errorResponse = ErrorResponse.of(
                                HttpStatus.BAD_REQUEST.value(),
                                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                                ex.getMessage(),
                                request.getRequestURI());

                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
        }

        // 잘못된 상태에서의 요청 에러 (경매 진행 중 등)
        @ExceptionHandler(IllegalStateException.class)
        public ResponseEntity<ErrorResponse> handleIllegalStateException(
                        IllegalStateException ex,
                        HttpServletRequest request) {
                log.warn("[User: {}] Invalid State: {}", getCurrentUserId(), ex.getMessage());

                ErrorResponse errorResponse = ErrorResponse.of(
                                HttpStatus.BAD_REQUEST.value(),
                                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                                ex.getMessage(),
                                request.getRequestURI());

                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
        }

        // 리소스를 찾을 수 없음 (404)
        @ExceptionHandler(ResourceNotFoundException.class)
        public ResponseEntity<ErrorResponse> handleResourceNotFoundException(
                        ResourceNotFoundException ex,
                        HttpServletRequest request) {
                log.warn("[User: {}] Resource Not Found: {}", getCurrentUserId(), ex.getMessage());

                ErrorResponse errorResponse = ErrorResponse.of(
                                HttpStatus.NOT_FOUND.value(),
                                HttpStatus.NOT_FOUND.getReasonPhrase(),
                                ex.getMessage(),
                                request.getRequestURI());

                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(errorResponse);
        }

        // 인증 실패 (401)
        @ExceptionHandler(UnauthorizedException.class)
        public ResponseEntity<ErrorResponse> handleUnauthorizedException(
                        UnauthorizedException ex,
                        HttpServletRequest request) {
                log.warn("[User: {}] Unauthorized: {}", getCurrentUserId(), ex.getMessage());

                ErrorResponse errorResponse = ErrorResponse.of(
                                HttpStatus.UNAUTHORIZED.value(),
                                HttpStatus.UNAUTHORIZED.getReasonPhrase(),
                                ex.getMessage(),
                                request.getRequestURI());

                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorResponse);
        }

        // 권한 없음 (403)
        @ExceptionHandler(ForbiddenException.class)
        public ResponseEntity<ErrorResponse> handleForbiddenException(
                        ForbiddenException ex,
                        HttpServletRequest request) {
                log.warn("[User: {}] Forbidden: {}", getCurrentUserId(), ex.getMessage());

                ErrorResponse errorResponse = ErrorResponse.of(
                                HttpStatus.FORBIDDEN.value(),
                                HttpStatus.FORBIDDEN.getReasonPhrase(),
                                ex.getMessage(),
                                request.getRequestURI());

                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(errorResponse);
        }

        // @Valid 유효성 검사 실패 (DTO 검증 에러)
        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<ErrorResponse> handleValidationExceptions(
                        MethodArgumentNotValidException ex,
                        HttpServletRequest request) {

                // 필드별 에러 메시지
                String errorMessage = ex.getBindingResult().getAllErrors().stream()
                                .map(error -> {
                                        String fieldName = ((FieldError) error).getField();
                                        String message = error.getDefaultMessage();
                                        return fieldName + ": " + message;
                                })
                                .collect(Collectors.joining(", "));

                log.warn("[User: {}] Validation Error: {}", getCurrentUserId(), errorMessage);

                ErrorResponse errorResponse = ErrorResponse.of(
                                HttpStatus.BAD_REQUEST.value(),
                                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                                errorMessage,
                                request.getRequestURI());

                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
        }

        // SQL 에러
        @ExceptionHandler(DataIntegrityViolationException.class)
        public ResponseEntity<ErrorResponse> handleDBException(
                        DataIntegrityViolationException ex,
                        HttpServletRequest request) {
                log.error("[User: {}] SQL Error: {}", getCurrentUserId(), ex.getMessage());

                HttpStatus status;
                String message;

                if (ex instanceof DuplicateKeyException) {
                        status = HttpStatus.CONFLICT;
                        message = "이미 존재하는 데이터입니다.";
                } else {
                        status = HttpStatus.BAD_REQUEST;
                        message = "데이터베이스 처리 중 오류가 발생했습니다. (입력값 확인 필요)";
                }

                ErrorResponse errorResponse = ErrorResponse.of(
                                status.value(),
                                status.getReasonPhrase(),
                                message,
                                request.getRequestURI());

                return ResponseEntity.status(status).body(errorResponse);
        }

        // 외부 API 호출 실패 (추론 서버 등)
        @ExceptionHandler(ExternalApiException.class)
        public ResponseEntity<ErrorResponse> handleExternalApiException(
                        ExternalApiException ex,
                        HttpServletRequest request) {
                log.error("[User: {}] External API Error: {}", getCurrentUserId(), ex.getMessage(), ex);

                ErrorResponse errorResponse = ErrorResponse.of(
                                HttpStatus.BAD_GATEWAY.value(),
                                HttpStatus.BAD_GATEWAY.getReasonPhrase(),
                                "외부 서비스와의 통신에 실패했습니다. 잠시 후 다시 시도해주세요.",
                                request.getRequestURI());

                return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(errorResponse);
        }

        // 그 외 모든 에러
        @ExceptionHandler(Exception.class)
        public ResponseEntity<ErrorResponse> handleException(
                        Exception ex,
                        HttpServletRequest request) {
                log.error("[User: {}] Unexpected Error: ", getCurrentUserId(), ex);

                ErrorResponse errorResponse = ErrorResponse.of(
                                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                                HttpStatus.INTERNAL_SERVER_ERROR.getReasonPhrase(),
                                "서버 내부 오류가 발생했습니다. 관리자에게 문의하세요.",
                                request.getRequestURI());

                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }

        private String getCurrentUserId() {
                try {
                        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                        if (authentication != null && authentication.getPrincipal() instanceof String) {
                                return (String) authentication.getPrincipal();
                        }
                } catch (Exception e) {
                        // ignore
                }
                return "anonymous";
        }
}