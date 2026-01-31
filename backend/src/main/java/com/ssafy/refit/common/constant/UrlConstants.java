package com.ssafy.refit.common.constant;

import java.util.List;

public class UrlConstants {
    // 토큰 만료를 무시할 URL 목록
    public static final List<String> TOKEN_IGNORE_URLS = List.of(
            "/api/auth/login",
            "/api/auth/signup",
            "/api/auth/token/refresh",
            "/api/auth/check-email",
            "/api/auth/check-nickname",
            "/api/auth/verification-code/send",
            "/api/auth/password/reset",
            "/ws/**"
    );

    // GET 요청에 대해서만 토큰 만료를 무시할 URL 목록 (조회 API)
    public static final List<String> TOKEN_IGNORE_GET_URLS = List.of(
            "/api/metadata/**",
            "/api/clothes/*",         // 옷 상세 조회 (GET)
            "/api/clothes/user/**"    // 유저별 옷 목록 (GET)
    );
}
