package com.ssafy.refit.common.email.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.Random;
import java.util.concurrent.TimeUnit;

/**
 * 인증 코드 서비스
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class VerificationCodeService {

    private final RedisTemplate<String, String> redisTemplate;
    
    private static final String VERIFICATION_CODE_PREFIX = "verification_code:";
    private static final long CODE_VALIDITY_MINUTES = 5; // 5분

    /**
     * 6자리 랜덤 인증 코드 생성
     */
    private String generateCode() {
        Random random = new Random();
        int code = 100000 + random.nextInt(900000); // 100000 ~ 999999
        return String.valueOf(code);
    }

    /**
     * 인증 코드 생성 및 저장
     */
    public String createVerificationCode(String email) {
        String code = generateCode();
        String key = VERIFICATION_CODE_PREFIX + email;
        
        // Redis에 저장 (5분 TTL)
        redisTemplate.opsForValue().set(key, code, CODE_VALIDITY_MINUTES, TimeUnit.MINUTES);
        
        log.debug("인증 코드 생성 - 이메일: {}, 코드: {}", email, code);
        return code;
    }

    /**
     * 인증 코드 검증
     */
    public boolean verifyCode(String email, String code) {
        String key = VERIFICATION_CODE_PREFIX + email;
        String storedCode = redisTemplate.opsForValue().get(key);
        
        if (storedCode != null && storedCode.equals(code)) {
            // 인증 성공 시 코드 삭제 (재사용 방지)
            redisTemplate.delete(key);
            log.debug("인증 성공 - 이메일: {}", email);
            return true;
        }
        
        log.debug("인증 실패 - 이메일: {}", email);
        return false;
    }
}
