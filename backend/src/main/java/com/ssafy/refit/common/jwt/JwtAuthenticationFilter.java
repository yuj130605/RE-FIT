package com.ssafy.refit.common.jwt;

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

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        // 헤더에서 토큰 꺼내기
        String token = jwtTokenProvider.resolveToken(request);

        // 토큰이 있고 유효하다면
        if (token != null && jwtTokenProvider.validateToken(token)) {
            // Access Token인지 확인 (Refresh Token은 인증에 사용 불가)
            String tokenType = jwtTokenProvider.getTokenType(token);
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
    }
}
