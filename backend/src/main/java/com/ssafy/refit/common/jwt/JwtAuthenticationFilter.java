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

import java.io.IOException;
import java.util.Collections;

/**
 * JWT 인증 필터 (임시 버전)
 * TODO: User 도메인 구현 후 DB 조회 로직 추가 필요
 */
@Slf4j
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final ObjectMapper objectMapper;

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

                    // 임시: 기본 권한으로 인증 객체 생성
                    // TODO: User 도메인 구현 후 DB에서 실제 권한 조회
                    UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                            userId, // principal (사용자 ID)
                            null,   // credentials
                            Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER")) // 기본 권한
                    );

                    SecurityContextHolder.getContext().setAuthentication(authentication);
                    log.debug("JWT 인증 성공 - 사용자 ID: {}", userId);
                } else {
                    log.warn("Access Token이 아닙니다. 타입: {}", tokenType);
                }
            }

            // 다음 필터로 넘기기
            chain.doFilter(request, response);
            
        } catch (ExpiredJwtException e) {
            // Access Token 만료 시 - 프론트엔드가 refresh를 시도
            log.warn("만료된 JWT 토큰입니다.");
            
            ErrorResponse errorResponse = ErrorResponse.of(
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "TOKEN_EXPIRED",
                    "Access token이 만료되었습니다.",
                    request.getRequestURI()
            );
            
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
            
        } catch (Exception e) {
            // 다른 JWT 에러 (잘못된 서명, 형식 등)
            log.error("JWT 토큰 검증 실패: {}", e.getMessage());
            // 인증 실패로 처리하고 다음 필터로 (Spring Security가 처리)
            chain.doFilter(request, response);
        }
    }
}
