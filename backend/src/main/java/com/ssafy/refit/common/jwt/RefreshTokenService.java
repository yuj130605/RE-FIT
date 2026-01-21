package com.ssafy.refit.common.jwt;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RedisTemplate<String, String> redisTemplate;

    @Value("${jwt.refresh-token-validity-ms}")
    private long refreshTokenValidTime;

    private static final String REFRESH_TOKEN_PREFIX = "refresh_token:";

    /**
     * Refresh Token 저장
     * @param userPk 사용자 ID
     * @param refreshToken Refresh Token
     */
    public void saveRefreshToken(String userPk, String refreshToken) {
        String key = REFRESH_TOKEN_PREFIX + userPk;
        redisTemplate.opsForValue().set(key, refreshToken, refreshTokenValidTime, TimeUnit.MILLISECONDS);
        log.debug("Refresh Token 저장 완료 - 사용자: {}", userPk);
    }

    /**
     * Refresh Token 조회
     * @param userPk 사용자 ID
     * @return Refresh Token (없으면 null)
     */
    public String getRefreshToken(String userPk) {
        String key = REFRESH_TOKEN_PREFIX + userPk;
        return redisTemplate.opsForValue().get(key);
    }

    /**
     * Refresh Token 삭제 (로그아웃)
     * @param userPk 사용자 ID
     */
    public void deleteRefreshToken(String userPk) {
        String key = REFRESH_TOKEN_PREFIX + userPk;
        redisTemplate.delete(key);
        log.debug("Refresh Token 삭제 완료 - 사용자: {}", userPk);
    }

    /**
     * Refresh Token 검증
     * @param userPk 사용자 ID
     * @param refreshToken 검증할 Refresh Token
     * @return 유효하면 true, 아니면 false
     */
    public boolean validateRefreshToken(String userPk, String refreshToken) {
        String storedToken = getRefreshToken(userPk);
        return storedToken != null && storedToken.equals(refreshToken);
    }
}
