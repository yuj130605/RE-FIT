package com.ssafy.refit.domain.user.controller;

import com.ssafy.refit.common.email.service.MailService;
import com.ssafy.refit.common.email.service.VerificationCodeService;
import com.ssafy.refit.common.email.dto.SendVerificationRequest;
import com.ssafy.refit.common.email.dto.VerifyCodeRequest;
import com.ssafy.refit.common.email.dto.VerifyCodeResponse;
import com.ssafy.refit.common.jwt.RefreshTokenService;
import com.ssafy.refit.domain.user.dto.CheckEmailResponse;
import com.ssafy.refit.domain.user.dto.CheckNicknameResponse;
import com.ssafy.refit.domain.user.dto.LoginRequest;
import com.ssafy.refit.domain.user.dto.LoginResponse;
import com.ssafy.refit.domain.user.dto.ResetPasswordRequest;
import com.ssafy.refit.domain.user.dto.SignupRequest;
import com.ssafy.refit.domain.user.dto.SignupResponse;
import com.ssafy.refit.domain.user.dto.TokenRefreshResponse;
import com.ssafy.refit.domain.user.service.UserService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 인증/인가 컨트롤러
 */
@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final VerificationCodeService verificationCodeService;
    private final MailService mailService;
    private final RefreshTokenService refreshTokenService;

    /**
     * 일반 회원가입
     */
    @PostMapping("/signup")
    public ResponseEntity<SignupResponse> signup(@Valid @RequestBody SignupRequest request) {
        SignupResponse response = userService.signup(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * 일반 로그인
     */
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse httpResponse) {
        
        // 로그인 처리
        LoginResponse response = userService.login(request);
        
        // Refresh Token을 HttpOnly Cookie로 설정
        String refreshToken = refreshTokenService.getRefreshToken(String.valueOf(response.getUserId()));
        refreshTokenService.setRefreshTokenCookie(httpResponse, refreshToken);
        
        return ResponseEntity.ok(response);
    }

    /**
     * 로그아웃
     */
    @PostMapping("/logout")
    public ResponseEntity<String> logout(@AuthenticationPrincipal String userId) {
        // Refresh Token 삭제
        userService.logout(userId);
        return ResponseEntity.ok("로그아웃되었습니다.");
    }

    /**
     * Access Token 갱신
     */
    @PostMapping("token/refresh")
    public ResponseEntity<TokenRefreshResponse> refresh(
            @CookieValue(name = "refreshToken", required = false) String refreshToken,
            HttpServletResponse httpResponse) {
        
        if (refreshToken == null || refreshToken.isEmpty()) {
            throw new IllegalArgumentException("Refresh token이 없습니다. 다시 로그인 해주세요.");
        }
        log.debug("Refresh Token: {}", refreshToken);

        // Refresh Token 갱신
        TokenRefreshResponse response = userService.refreshToken(refreshToken);
        
        // 새 Refresh Token을 HttpOnly Cookie로 설정
        String newRefreshToken = refreshTokenService.getRefreshToken(String.valueOf(response.getUserId()));
        refreshTokenService.setRefreshTokenCookie(httpResponse, newRefreshToken);
        
        return ResponseEntity.ok(response);
    }

    /**
     * 이메일 중복 확인
     */
    @GetMapping("/check-email")
    public ResponseEntity<CheckEmailResponse> checkEmail(@RequestParam String email) {
        boolean available = userService.checkEmailAvailable(email);
        return ResponseEntity.ok(CheckEmailResponse.of(available));
    }

    /**
     * 닉네임 중복 확인
     */
    @GetMapping("/check-nickname")
    public ResponseEntity<CheckNicknameResponse> checkNickname(@RequestParam String nickname) {
        boolean available = userService.checkNicknameAvailable(nickname);
        return ResponseEntity.ok(CheckNicknameResponse.of(available));
    }

    /**
     * 인증 코드 전송
     */
    @PostMapping("/verification-code/send")
    public ResponseEntity<String> sendVerificationCode(@Valid @RequestBody SendVerificationRequest request) {
        String code = verificationCodeService.createVerificationCode(request.getEmail());
        
        // 이메일 발송
        mailService.sendVerificationCode(request.getEmail(), code);
        
        log.debug("=== 인증 코드: {} ===", code);
        return ResponseEntity.ok("인증 코드가 전송되었습니다.");
    }

    /**
     * 인증 코드 확인
     */
    @PostMapping("/verification-code/verify")
    public ResponseEntity<VerifyCodeResponse> verifyCode(@Valid @RequestBody VerifyCodeRequest request) {
        boolean verified = verificationCodeService.verifyCode(request.getEmail(), request.getCode());
        return ResponseEntity.ok(VerifyCodeResponse.of(verified));
    }

    /**
     * 비밀번호 재설정용 인증 코드 전송
     */
    @PostMapping("/password/send-code")
    public ResponseEntity<String> sendPasswordResetCode(@Valid @RequestBody SendVerificationRequest request) {
        // 이메일 존재 여부 확인
        if (!userService.checkEmailExists(request.getEmail())) {
            throw new IllegalArgumentException("가입되지 않은 이메일입니다.");
        }
        
        String code = verificationCodeService.createVerificationCode(request.getEmail());
        
        // 비밀번호 재설정용 이메일 발송
        mailService.sendPasswordResetCode(request.getEmail(), code);
        
        log.debug("=== 비밀번호 재설정 인증 코드: {} ===", code);
        return ResponseEntity.ok("인증 코드가 전송되었습니다.");
    }

    /**
     * 비밀번호 재설정 (인증 코드 검증 후 임시 비밀번호 발급)
     */
    @PostMapping("/password/reset")
    public ResponseEntity<String> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        // 인증 코드 검증
        boolean verified = verificationCodeService.verifyCode(request.getEmail(), request.getCode());
        if (!verified) {
            throw new IllegalArgumentException("인증 코드가 일치하지 않습니다.");
        }
        
        // 임시 비밀번호 생성
        String tempPassword = userService.resetPassword(request.getEmail());
        
        // 이메일 발송
        mailService.sendTempPassword(request.getEmail(), tempPassword);
        
        log.debug("=== 임시 비밀번호: {} ===", tempPassword);
        return ResponseEntity.ok("임시 비밀번호가 이메일로 전송되었습니다.");
    }
}
