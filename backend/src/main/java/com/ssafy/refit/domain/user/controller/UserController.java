package com.ssafy.refit.domain.user.controller;

import com.ssafy.refit.domain.user.dto.UserProfileResponse;
import com.ssafy.refit.domain.user.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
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
}
