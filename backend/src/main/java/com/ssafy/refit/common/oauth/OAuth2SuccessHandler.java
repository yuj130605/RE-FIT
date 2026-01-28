package com.ssafy.refit.common.oauth;

import com.ssafy.refit.common.jwt.JwtTokenProvider;
import com.ssafy.refit.common.jwt.RefreshTokenService;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class OAuth2SuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;
    private final RefreshTokenService refreshTokenService;
    
    @Value("${frontend.url}")
    private String frontServerBaseUrl;
    @Value("${frontend.port}")
    private String frontServerPort;

    @Value("${jwt.refresh-token-validity-ms}")
    private int refreshTokenValidTime;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) throws IOException {

        // 인증된 유저 정보 가져오기
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        Map<String, Object> attributes = oAuth2User.getAttributes();

        // 소셜 정보 확인
        OAuth2AuthenticationToken authToken = (OAuth2AuthenticationToken) authentication;
        String registrationId = authToken.getAuthorizedClientRegistrationId(); // "google" or "kakao"

        // 소셜 정보에 따라 ID 꺼내기
        String providerId = null;
        if ("google".equals(registrationId)) {
            providerId = String.valueOf(attributes.get("sub"));
        } else if ("kakao".equals(registrationId)) {
            providerId = String.valueOf(attributes.get("id"));
        }

        // 유저 조회 (Provider ID로)
        Optional<User> optionalUser = userRepository.findByProviderId(providerId);

        if (optionalUser.isEmpty()) {
            log.error("소셜 로그인 에러: DB에서 유저를 찾을 수 없습니다. ProviderId: {}", providerId);
            throw new IllegalStateException("USER_NOT_FOUND");
        }
        
        User dbUser = optionalUser.get();

        // JWT 토큰 생성 (Access Token, Refresh Token)
        String accessToken = jwtTokenProvider.createAccessToken(String.valueOf(dbUser.getUserId()));
        String refreshToken = jwtTokenProvider.createRefreshToken(String.valueOf(dbUser.getUserId()));

        // Redis에 Refresh Token 저장
        refreshTokenService.saveRefreshToken(String.valueOf(dbUser.getUserId()), refreshToken);

        // Refresh Token을 HttpOnly 쿠키에 설정
        Cookie refreshCookie = new Cookie("refreshToken", refreshToken);
        refreshCookie.setHttpOnly(true);
        refreshCookie.setSecure(false); // 로컬 개발(http)에서는 false, 배포(https) 시 true로 변경 필요
        refreshCookie.setPath("/");
        refreshCookie.setMaxAge(refreshTokenValidTime);
        response.addCookie(refreshCookie);

        // 프론트엔드 URL base 처리 ({baseUrl} 문자열이 있으면 현재 요청 도메인으로 치환)
        String targetBaseUrl = frontServerBaseUrl;
        if (targetBaseUrl.contains("{baseUrl}")) {
            String domain = String.format("%s://%s", request.getScheme(), request.getServerName());
            targetBaseUrl = targetBaseUrl.replace("{baseUrl}", domain);
        }

        // 프론트엔드로 리다이렉트 (Access Token만 쿼리 파라미터로 전달)
        String redirectURL = String.format("%s:%s/oauth/callback", targetBaseUrl, frontServerPort);
        String targetUrl = UriComponentsBuilder.fromUriString(redirectURL)
                .queryParam("accessToken", accessToken)
                .build().toUriString();

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}
