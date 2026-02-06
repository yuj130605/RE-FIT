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
    private final HttpCookieOAuth2AuthorizationRequestRepository httpCookieOAuth2AuthorizationRequestRepository;

    @Value("${nginx.server.url}")
    private String nginxServerUrl;

    @Value("${nginx.server.port}")
    private String nginxServerPort;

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
        String accessToken = jwtTokenProvider.createAccessToken(String.valueOf(dbUser.getUserId()),
                dbUser.getRole().name());
        String refreshToken = jwtTokenProvider.createRefreshToken(String.valueOf(dbUser.getUserId()),
                dbUser.getRole().name());

        // Redis에 Refresh Token 저장
        refreshTokenService.saveRefreshToken(String.valueOf(dbUser.getUserId()), refreshToken);

        // Refresh Token을 HttpOnly 쿠키에 설정
        refreshTokenService.setRefreshTokenCookie(response, refreshToken);

        // 인증 과정에서 생성된 쿠키(Authorization Request, Redirect URI) 삭제
        httpCookieOAuth2AuthorizationRequestRepository.removeAuthorizationRequestCookies(request, response);

        // 프로필 완성도 체크
        boolean needsOnboarding = dbUser.getNickname() == null
                || dbUser.getGender() == null
                || dbUser.getHeight() == null
                || dbUser.getWeight() == null
                || dbUser.getBodyType() == null;

        // Fragment(#)를 사용하여 토큰이 서버 로그에 남지 않도록 함
        String redirectURL = String.format("%s:%s/oauth/callback", nginxServerUrl, nginxServerPort);
        String targetUrl = redirectURL + "#" +
                "accessToken=" + accessToken +
                "&userId=" + dbUser.getUserId() +
                "&needsOnboarding=" + needsOnboarding;

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}
