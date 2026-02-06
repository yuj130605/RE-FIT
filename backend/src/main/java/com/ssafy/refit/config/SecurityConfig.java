package com.ssafy.refit.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.refit.common.dto.ErrorResponse;
import com.ssafy.refit.common.jwt.JwtAuthenticationFilter;
import com.ssafy.refit.common.jwt.JwtTokenProvider;
import com.ssafy.refit.common.oauth.CustomOAuth2UserService;
import com.ssafy.refit.common.oauth.OAuth2AuthenticationFailureHandler;
import com.ssafy.refit.common.oauth.OAuth2SuccessHandler;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.beans.factory.annotation.Value;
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
        private final OAuth2AuthenticationFailureHandler oAuth2AuthenticationFailureHandler;
        private final com.ssafy.refit.common.oauth.HttpCookieOAuth2AuthorizationRequestRepository httpCookieOAuth2AuthorizationRequestRepository;
        private final ObjectMapper objectMapper;

        @Value("${frontend.server.url}")
        private String frontendUrl;

        @Value("${frontend.server.port}")
        private String frontendPort;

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
                                // .cors(cors -> cors.configurationSource(corsConfigurationSource())) // CORS 설정
                                // 적용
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
                                                // OAuth2 인증 경로 접근 허용
                                                .requestMatchers("/oauth2/**", "/login/oauth2/**").permitAll()
                                                // 인증/인가 API 접근 권한 설정
                                                .requestMatchers("/api/auth/logout").authenticated()
                                                .requestMatchers("/api/auth/**").permitAll()
                                                // 메타데이터 API 접근 권한 설정
                                                .requestMatchers("/api/metadata/body-types", "/api/metadata/styles",
                                                                "/api/metadata/categories")
                                                .permitAll()
                                                // 사용자 API 접근 권한 설정
                                                .requestMatchers("/api/users/**").authenticated()
                                                // 옷장 API 접근 권한 설정
                                                .requestMatchers(HttpMethod.GET, "/api/clothes/**").permitAll()
                                                .requestMatchers("/api/clothes/**").authenticated()
                                                // 경매 API 접근 권한 설정
                                                .requestMatchers(HttpMethod.GET, "/api/auctions/**").permitAll()
                                                .requestMatchers("/api/auctions/**").authenticated()
                                                // 관심 매물 API 접근 권한 설정
                                                .requestMatchers("/api/wishlists/**").authenticated()
                                                // 채팅 API 접근 권한 설정
                                                .requestMatchers("/api/chats/**").authenticated()
                                                // 거래 API 접근 권한 설정
                                                .requestMatchers("/api/trades/**").authenticated()
                                                // 구매 요청 API 접근 권한 설정
                                                .requestMatchers("/api/purchase-requests/**").authenticated()
                                                // 가상 피팅 API 접근 권한 설정
                                                .requestMatchers("/api/fittings/**").authenticated()
                                                // 스냅 & 중고 아이템 추천 API 경로 접근 허용
                                                .requestMatchers(HttpMethod.GET, "/api/snaps/**").permitAll()
                                                .requestMatchers(HttpMethod.GET, "/api/used/**").permitAll()
                                                // 그 외 모든 요청 인증 필요
                                                .anyRequest().authenticated())
                                .oauth2Login(oauth2 -> oauth2
                                                .authorizationEndpoint(endpoint -> endpoint
                                                                .baseUri("/oauth2/authorization")
                                                                .authorizationRequestRepository(
                                                                                httpCookieOAuth2AuthorizationRequestRepository))
                                                .userInfoEndpoint(userInfo -> userInfo
                                                                .userService(customOAuth2UserService))
                                                .successHandler(oAuth2SuccessHandler)
                                                .failureHandler(oAuth2AuthenticationFailureHandler))
                                .addFilterBefore(new JwtAuthenticationFilter(jwtTokenProvider, objectMapper),
                                                UsernamePasswordAuthenticationFilter.class)
                                // 인증 실패 시 JSON 응답
                                .exceptionHandling(exception -> exception
                                                .authenticationEntryPoint((request, response, authException) -> {
                                                        ErrorResponse errorResponse = ErrorResponse.of(
                                                                        HttpServletResponse.SC_UNAUTHORIZED,
                                                                        "UNAUTHORIZED",
                                                                        "인증이 필요합니다.",
                                                                        request.getRequestURI());

                                                        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                                                        response.setContentType("application/json;charset=UTF-8");
                                                        response.getWriter().write(
                                                                        objectMapper.writeValueAsString(errorResponse));
                                                }))
                                .formLogin(form -> form.disable()) // 폼 로그인 비활성화
                                .httpBasic(basic -> basic.disable()); // HTTP Basic 인증 비활성화

                return http.build();
        }

        // @Bean
        // public CorsConfigurationSource corsConfigurationSource() {
        // CorsConfiguration configuration = new CorsConfiguration();
        //
        // String frontendOrigin;
        // if (frontendUrl.startsWith("http")) {
        // frontendOrigin = frontendUrl + ":" + frontendPort;
        // } else {
        // frontendOrigin = "http://" + frontendUrl + ":" + frontendPort;
        // }
        // configuration.setAllowedOrigins(Arrays.asList(frontendOrigin));
        //
        // // 허용할 HTTP 메서드
        // configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE",
        // "PATCH", "OPTIONS"));
        //
        // // 허용할 헤더
        // configuration.setAllowedHeaders(Arrays.asList("*"));
        //
        // // 자격 증명 허용 (쿠키 등)
        // configuration.setAllowCredentials(true);
        //
        // UrlBasedCorsConfigurationSource source = new
        // UrlBasedCorsConfigurationSource();
        // source.registerCorsConfiguration("/**", configuration);
        // return source;
        // }

}
