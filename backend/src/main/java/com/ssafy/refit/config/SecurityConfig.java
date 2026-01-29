package com.ssafy.refit.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.refit.common.jwt.JwtAuthenticationFilter;
import com.ssafy.refit.common.jwt.JwtTokenProvider;
import com.ssafy.refit.common.oauth.CustomOAuth2UserService;
import com.ssafy.refit.common.oauth.OAuth2SuccessHandler;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtTokenProvider jwtTokenProvider;
    private final CustomOAuth2UserService customOAuth2UserService;
    private final OAuth2SuccessHandler oAuth2SuccessHandler;
    private final ObjectMapper objectMapper;

        /**
         * 비밀번호 암호화 PasswordEncoder Bean
         */
        @Bean
        public PasswordEncoder passwordEncoder() {
                return new BCryptPasswordEncoder();
        }

        @Bean
        public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                http
                                .csrf(csrf -> csrf.disable())
                                // 세션 기반 인증 비활성화
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                                .authorizeHttpRequests(auth -> auth
                                                // 정적 리소스 및 루트 경로 접근 허용
                                                .requestMatchers("/", "/index.html", "/favicon.ico").permitAll()
                                                .requestMatchers("/css/**", "/js/**", "/images/**", "/static/**")
                                                .permitAll()
                                                // WebSocket handshake endpoint (SockJS) 허용
                                                .requestMatchers("/ws/**", "/ws").permitAll()
                                                // Swagger API 문서 접근 허용
                                                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()
                                                // 인증/인가 API 접근 권한 설정
                                                .requestMatchers("/api/auth/logout").authenticated()
                                                .requestMatchers("/api/auth/**").permitAll()
                                                // 메타데이터 API 접근 권한 설정
                                                .requestMatchers("/api/metadata/body-types", "/api/metadata/styles",
                                                                "/api/metadata/categories")
                                                .permitAll()
                                                // 매물 API 접근 권한 설정
                                                .requestMatchers(HttpMethod.GET, "/api/sale/**").permitAll()
                                                .requestMatchers(HttpMethod.POST, "/api/sale/**", "/api/sale-image")
                                                .authenticated()
                                                .requestMatchers(HttpMethod.PUT, "/api/sale/**").authenticated()
                                                .requestMatchers(HttpMethod.DELETE, "/api/sale/**").authenticated()
                                                // 사용자 API 접근 권한 설정
                                                .requestMatchers("/api/user/**").authenticated()
                                                // 옷장 API 접근 권한 설정
                                                .requestMatchers(HttpMethod.GET, "/api/clothes/search",
                                                                "/api/clothes/{clothesId}")
                                                .permitAll()
                                                .requestMatchers("/api/clothes/**").authenticated()
                                                // 경매 API 접근 권한 설정
                                                .requestMatchers(HttpMethod.GET, "/api/bid/**").permitAll()
                                                .requestMatchers("/api/bid/**").authenticated()
                                                // 관심 매물 API 접근 권한 설정
                                                .requestMatchers("/api/wishlist/**").authenticated()
                                                // 채팅 API 접근 권한 설정
                                                .requestMatchers("/api/chats/**").authenticated()
                                                // 스냅 & 중고 아이템 추천 API 경로 접근 허용
                                                .requestMatchers(HttpMethod.GET, "/api/snaps/**").permitAll()
                                                .requestMatchers(HttpMethod.GET, "/api/used/**").permitAll()
                                                // TODO: 코디 및 가상 피팅 API 접근 권한 설정 추가 필요

                                                // 그 외 모든 요청 인증 필요
                                                .anyRequest().authenticated())
                                .oauth2Login(oauth2 -> oauth2
                                                .userInfoEndpoint(userInfo -> userInfo
                                                                .userService(customOAuth2UserService))
                                                .successHandler(oAuth2SuccessHandler))
                                .addFilterBefore(new JwtAuthenticationFilter(jwtTokenProvider),
                                                UsernamePasswordAuthenticationFilter.class)
                                .formLogin(form -> form.disable()) // 폼 로그인 비활성화
                                .httpBasic(basic -> basic.disable()); // HTTP Basic 인증 비활성화

                return http.build();
        }
}
