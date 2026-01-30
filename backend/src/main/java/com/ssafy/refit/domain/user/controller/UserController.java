package com.ssafy.refit.domain.user.controller;

import com.ssafy.refit.domain.trade.dto.TradeHistoryResponse;
import com.ssafy.refit.domain.user.dto.*;
import com.ssafy.refit.domain.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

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

    /**
     * 사용자 아바타 조회 (본인만)
     */
    @GetMapping("/{userId}/avatar")
    public ResponseEntity<AvatarResponse> getUserAvatar(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId) {

        AvatarResponse response = userService.getUserAvatar(userId, tokenUserId);
        return ResponseEntity.ok(response);
    }

    /**
     * 사용자 아바타 업데이트
     * - 이미지를 업로드하여 AI 서버에서 아바타 생성 요청
     * - 비동기로 처리되며 즉시 응답 반환
     */
    @PatchMapping("/{userId}/avatar")
    public ResponseEntity<String> updateUserAvatar(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId,
            @RequestPart("image") MultipartFile image,
            @RequestParam(value = "realismLevel", required = false, defaultValue = "3") Integer realismLevel) {

        userService.updateAvatar(userId, tokenUserId, image, realismLevel);
        return ResponseEntity.ok("아바타 생성 요청이 접수되었습니다. 잠시 후 아바타가 업데이트됩니다.");
    }

    @DeleteMapping("/{userId}/avatar")
    public ResponseEntity<String> deleteUserAvatar(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId) {

        userService.deleteAvatar(userId, tokenUserId);
        return ResponseEntity.ok("아바타가 기본 아바타로 초기화되었습니다.");
    }

    /**
     * 사용자 선호 스타일 조회
     */
    @GetMapping("/{userId}/preference-styles")
    public ResponseEntity<UserPreferenceStylesResponse> getUserPreferencesStyles(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId) {

        UserPreferenceStylesResponse response = userService.getUserPreferencesStyles(userId, tokenUserId);
        return ResponseEntity.ok(response);
    }

    /**
     * 사용자 선호 스타일 저장
     * - styleIds: [1, 2, 3] 등 스타일 ID 리스트
     */
    @PostMapping("/{userId}/preference-styles")
    public ResponseEntity<Void> saveUserPreferenceStyles(
            @PathVariable Integer userId,
            @AuthenticationPrincipal String tokenUserId,
            @RequestBody @Valid SaveUserPreferenceStylesRequest request) {

        userService.saveUserPreferenceStyles(userId, tokenUserId, request.getStyleIds());
        return ResponseEntity.ok().build();
    }

    /**
     * 사용자 선호 스타일 삭제
     * - DELETE /api/users/{userId}/preference-styles?styleIds=1,2,3
     */
    @DeleteMapping("/{userId}/preference-styles")
    public ResponseEntity<Void> deleteUserPreferenceStyles(
            @PathVariable Integer userId,
            @RequestParam List<Short> styleIds,
            @AuthenticationPrincipal String tokenUserId) {

        userService.deleteUserPreferenceStyles(userId, tokenUserId, styleIds);
        return ResponseEntity.ok().build();
    }


    @GetMapping("/{userId}/history/purchase")
    public ResponseEntity<PageResponse<TradeHistoryResponse>> getUserPurchaseHistory(
            @PathVariable Integer userId,
            @RequestParam(required = false) TradeStatus status,
            @RequestParam(defaultValue = "1") int page,
            @AuthenticationPrincipal String tokenUserId) {

        if (page < 1) page = 1;
        int itemSize = 10;
        Pageable pageable = PageRequest.of(page - 1, itemSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        PageResponse<TradeHistoryResponse> response = userService.getUserPurchaseHistory(userId, tokenUserId, status, pageable);
        return ResponseEntity.ok(response);
    }

    /**
     * 사용자 판매 내역 조회
     */
    @GetMapping("/{userId}/history/sales")
    public ResponseEntity<PageResponse<TradeHistoryResponse>> getUserSalesHistory(
            @PathVariable Integer userId,
            @RequestParam(required = false) TradeStatus status,
            @RequestParam(defaultValue = "1") int page,
            @AuthenticationPrincipal String tokenUserId) {

        if (page < 1) page = 1;
        int itemSize = 10;
        Pageable pageable = PageRequest.of(page - 1, itemSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        PageResponse<TradeHistoryResponse> response = userService.getUserSalesHistory(userId, tokenUserId, status, pageable);
        return ResponseEntity.ok(response);
    }
}
