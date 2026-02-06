package com.ssafy.refit.common.oauth;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Slf4j
@Component
@lombok.RequiredArgsConstructor
public class OAuth2AuthenticationFailureHandler implements AuthenticationFailureHandler {

    private final com.ssafy.refit.common.oauth.HttpCookieOAuth2AuthorizationRequestRepository httpCookieOAuth2AuthorizationRequestRepository;

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
            AuthenticationException exception) throws IOException, ServletException {

        // 에러 로그 출력
        // authorization_request_not_found 에러는 "이미 성공한 요청의 중복/만료"인 경우가 많으므로 INFO 레벨로
        // 낮추고, 사용자에게는 에러 없이 로그인 페이지로 안내
        if (exception.getMessage().contains("authorization_request_not_found")) {
            log.info("OAuth2 Replay Detect: Authorization Request not found. Redirecting to login page.");
            httpCookieOAuth2AuthorizationRequestRepository.removeAuthorizationRequestCookies(request, response);
            response.sendRedirect("/login");
            return;
        }

        log.error("OAuth2 Login Failed: {} - {}", exception.getClass().getSimpleName(), exception.getMessage());
        exception.printStackTrace();

        httpCookieOAuth2AuthorizationRequestRepository.removeAuthorizationRequestCookies(request, response);

        // 실패 시 리다이렉트할 경로 (기존 동작 유지)
        // 필요하다면 에러 메시지를 파라미터로 추가할 수 있음
        response.sendRedirect("/login?error=" + exception.getMessage());
    }
}
