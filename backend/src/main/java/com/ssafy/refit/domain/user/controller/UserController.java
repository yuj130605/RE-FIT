package com.ssafy.refit.domain.user.controller;

import com.ssafy.refit.domain.user.dto.ChangePasswordRequest;
import com.ssafy.refit.domain.user.dto.DeleteAccountRequest;
import com.ssafy.refit.domain.user.dto.UpdateProfileRequest;
import com.ssafy.refit.domain.user.dto.UserProfileResponse;
import com.ssafy.refit.domain.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 사용자 프로필 컨트롤러
 */
@Slf4j
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    /**
     * 사용자 프로필 조회
     * - 본인: 전체 정보 (이메일, 아바타 포함)
     * - 타인: 닉네임, 성별, 키, 몸무게, 체형, 가입 방식, 가입일
     */
    @GetMapping("/{userId}")
    public ResponseEntity<UserProfileResponse> getUserProfile(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId) {
        
        UserProfileResponse response = userService.getUserProfile(userId, tokenUserId);
        return ResponseEntity.ok(response);
    }

    /**
     * 사용자 프로필 수정
     * - 본인만 수정 가능
     */
    @PatchMapping("/{userId}")
    public ResponseEntity<UserProfileResponse> updateProfile(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId,
            @Valid @RequestBody UpdateProfileRequest request) {
        
        UserProfileResponse response = userService.updateProfile(userId, tokenUserId, request);
        return ResponseEntity.ok(response);
    }

    /**
     * 비밀번호 변경
     * - 본인만 변경 가능
     * - 현재 비밀번호 확인 필요
     */
    @PostMapping("/{userId}/password")
    public ResponseEntity<String> changePassword(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId,
            @Valid @RequestBody ChangePasswordRequest request) {
        
        userService.changePassword(userId, tokenUserId, request);
        return ResponseEntity.ok("비밀번호가 성공적으로 변경되었습니다.");
    }

    /**
     * 회원 탈퇴
     * - 본인만 탈퇴 가능
     * - 비밀번호 확인 필요 (일반 계정)
     * - OAuth 계정은 비밀번호 입력 없이 탈퇴 가능
     */
    @DeleteMapping("/{userId}")
    public ResponseEntity<String> deleteAccount(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId,
            @Valid @RequestBody DeleteAccountRequest request) {

        userService.deleteAccount(userId, tokenUserId, request);
        return ResponseEntity.ok("회원 탈퇴가 완료되었습니다.");
    }
}
