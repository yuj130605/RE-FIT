package com.ssafy.refit.common.jwt;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.refit.common.dto.ErrorResponse;
import io.jsonwebtoken.ExpiredJwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import org.springframework.util.AntPathMatcher;
import com.ssafy.refit.common.constant.UrlConstants;

import java.io.IOException;
import java.util.Collections;

/**
 * JWT 인증 필터
 */
@Slf4j
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final ObjectMapper objectMapper;
    private final AntPathMatcher pathMatcher = new AntPathMatcher();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        try {
            // 헤더에서 토큰 꺼내기
            String token = jwtTokenProvider.resolveToken(request);

            // 토큰이 있으면 직접 파싱 (ExpiredJwtException을 잡기 위해)
            if (token != null) {
                // 토큰 타입 확인 (만료 시 ExpiredJwtException 발생)
                String tokenType = jwtTokenProvider.getTokenType(token);
                
                // Access Token인지 확인 (Refresh Token은 인증에 사용 불가)
                if ("access".equals(tokenType)) {
                    String userId = jwtTokenProvider.getUserPk(token);
                    String role = jwtTokenProvider.getRole(token);

                    // 토큰의 권한으로 인증 객체 생성
                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userId, // principal (사용자 ID)
                            null,   // credentials
                            Collections.singletonList(new SimpleGrantedAuthority(role))
                    );

                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.debug("JWT 인증 성공 - 사용자 ID: {}, 권한: {}", userId, role);
                } else {
                    log.warn("Access Token이 아닙니다. 타입: {}", tokenType);
                }
            }

            // 다음 필터로 넘기기
            chain.doFilter(request, response);
            
        } catch (ExpiredJwtException e) {
            // Access Token 만료 시
            String userId = e.getClaims() != null ? e.getClaims().getSubject() : "알 수 없음";
            String tokenType = e.getClaims() != null ? (String) e.getClaims().get("type") : "알 수 없음";
            log.warn("[JWT 인증 실패] 토큰 타입: {}, 사용자 ID: {} - Access Token이 만료되었습니다.", tokenType, userId);

            String requestURI = request.getRequestURI();
            String requestMethod = request.getMethod();
            
            // 허용된 URL인지 확인
            boolean isAllowed = UrlConstants.TOKEN_IGNORE_URLS.stream()
                    .anyMatch(pattern -> pathMatcher.match(pattern, requestURI));

            // GET 요청에 대해서만 허용된 URL인지 확인
            if (!isAllowed && "GET".equalsIgnoreCase(requestMethod)) {
                isAllowed = UrlConstants.TOKEN_IGNORE_GET_URLS.stream()
                        .anyMatch(pattern -> pathMatcher.match(pattern, requestURI));
            }

            if (isAllowed) {
                log.debug("토큰 없이 허용됨 method: {}, path: {}", requestMethod, requestURI);
                chain.doFilter(request, response);
                return;
            }
            
            ErrorResponse errorResponse = ErrorResponse.of(
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "TOKEN_EXPIRED",
                    String.format("Access Token이 만료되었습니다. (사용자 ID: %s)", userId),
                    requestURI
            );
            
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
            
        } catch (Exception e) {
            // 다른 JWT 에러 (잘못된 서명, 형식 등)
            String token = jwtTokenProvider.resolveToken(request);
            String userId = "알 수 없음";
            String tokenType = "알 수 없음";

            if (token != null) {
                try {
                    userId = jwtTokenProvider.getUserPk(token);
                    tokenType = jwtTokenProvider.getTokenType(token);
                } catch (Exception ignored) {
                    // 파싱 실패 시 "알 수 없음" 유지
                }
            }

            log.error("[JWT 인증 실패] 토큰 타입: {}, 사용자 ID: {} - JWT 토큰 검증 실패: {}",
                tokenType, userId, e.getMessage());
            // 인증 실패로 처리하고 다음 필터로 (Spring Security가 처리)
            chain.doFilter(request, response);
        }
    }
}
