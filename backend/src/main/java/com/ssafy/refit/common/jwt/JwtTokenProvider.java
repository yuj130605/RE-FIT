package com.ssafy.refit.common.jwt;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;

@Slf4j
@Component
public class JwtTokenProvider {

    @Value("${jwt.secret}")
    private String secretKey;

    private Key key;

    @Value("${jwt.access-token-validity-ms}")
    private long accessTokenValidTime;

    @Value("${jwt.refresh-token-validity-ms}")
    private long refreshTokenValidTime;

    @PostConstruct
    public void init() {
        this.key = Keys.hmacShaKeyFor(secretKey.getBytes());
    }

    // Access Token 생성
    public String createAccessToken(String userPk, String role) {
        return createToken(userPk, role, accessTokenValidTime, "access");
    }

    // Refresh Token 생성
    public String createRefreshToken(String userPk, String role) {
        return createToken(userPk, role, refreshTokenValidTime, "refresh");
    }

    // 토큰 생성
    private String createToken(String userPk, String role, long validTime, String tokenType) {
        Date now = new Date();
        String token = Jwts.builder()
                .setSubject(userPk) // id
                .claim("type", tokenType) // 토큰 타입 구분
                .claim("role", role) // 사용자 권한
                .setIssuedAt(now)
                .setExpiration(new Date(now.getTime() + validTime))
                // HS256 (대칭키) - 같은 서버에서 생성과 검사를 하므로
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();

        log.debug("#############################################");
        if (tokenType.equals("access")) {
            log.debug("발급된 Access Token: Bearer {}", token);
        } else if (tokenType.equals("refresh")) {
            log.debug("발급된 Refresh Token: Bearer {}", token);
        }
        log.debug("#############################################");

        return token;
    }

    /**
     * 토큰에서 회원 id 추출
     * 
     * @param token JWT 토큰
     * @return 회원 id 정보 (userPk)
     */
    public String getUserPk(String token) {
        return Jwts.parserBuilder().setSigningKey(key).build()
                .parseClaimsJws(token).getBody().getSubject();
    }

    /**
     * 토큰에서 타입 추출
     * 
     * @param token JWT 토큰
     * @return 토큰 타입 ("access" / "refresh")
     */
    public String getTokenType(String token) {
        return Jwts.parserBuilder().setSigningKey(key).build()
                .parseClaimsJws(token).getBody().get("type", String.class);
    }

    /**
     * 토큰에서 권한 추출
     * 
     * @param token JWT 토큰
     * @return 사용자 권한 ("USER" / "ADMIN")
     */
    public String getRole(String token) {
        return Jwts.parserBuilder().setSigningKey(key).build()
                .parseClaimsJws(token).getBody().get("role", String.class);
    }

    /**
     * HTTP Request의 헤더에서 JWT 토큰 추출
     * 
     * @param request HTTP 요청
     * @return JWT 토큰 (없으면 null)
     */
    public String resolveToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        // "Bearer "로 시작하는지 확인
        if (bearerToken != null && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }

    /**
     * 토큰의 유효성 검사
     * 
     * @param token JWT 토큰
     * @return 유효한 토큰이면 true, 아니면 false
     */
    public boolean validateToken(String token) {
        try {
            Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token);
            return true;
        } catch (SecurityException | MalformedJwtException e) {
            String userId = extractUserIdSafely(token);
            String tokenType = extractTokenTypeSafely(token);
            log.error("[JWT 검증 실패] 토큰 타입: {}, 사용자 ID: {} - 잘못된 JWT 서명입니다.", tokenType, userId);
        } catch (ExpiredJwtException e) {
            String userId = e.getClaims() != null ? e.getClaims().getSubject() : "알 수 없음";
            String tokenType = e.getClaims() != null ? (String) e.getClaims().get("type") : "알 수 없음";
            log.warn("[JWT 검증 실패] 토큰 타입: {}, 사용자 ID: {} - 만료된 JWT 토큰입니다.", tokenType, userId);
        } catch (UnsupportedJwtException e) {
            String userId = extractUserIdSafely(token);
            String tokenType = extractTokenTypeSafely(token);
            log.error("[JWT 검증 실패] 토큰 타입: {}, 사용자 ID: {} - 지원되지 않는 JWT 토큰입니다.", tokenType, userId);
        } catch (IllegalArgumentException e) {
            String userId = extractUserIdSafely(token);
            String tokenType = extractTokenTypeSafely(token);
            log.error("[JWT 검증 실패] 토큰 타입: {}, 사용자 ID: {} - JWT 토큰이 잘못되었습니다.", tokenType, userId);
        }
        return false;
    }

    /**
     * 토큰에서 사용자 ID를 안전하게 추출 (파싱 실패 시 "알 수 없음" 반환)
     */
    private String extractUserIdSafely(String token) {
        try {
            return getUserPk(token);
        } catch (Exception e) {
            return "알 수 없음";
        }
    }

    /**
     * 토큰에서 토큰 타입을 안전하게 추출 (파싱 실패 시 "알 수 없음" 반환)
     */
    private String extractTokenTypeSafely(String token) {
        try {
            return getTokenType(token);
        } catch (Exception e) {
            return "알 수 없음";
        }
    }
}
