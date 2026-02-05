package com.ssafy.refit.domain.user.service;

import com.ssafy.refit.common.jwt.JwtTokenProvider;
import com.ssafy.refit.common.jwt.RefreshTokenService;
import com.ssafy.refit.domain.metadata.entity.BodyType;
import com.ssafy.refit.domain.metadata.entity.Style;
import com.ssafy.refit.domain.metadata.repository.BodyTypeRepository;
import com.ssafy.refit.domain.metadata.repository.StyleRepository;
import com.ssafy.refit.domain.trade.dto.TradeHistoryResponse;
import com.ssafy.refit.domain.trade.repository.TradeRepository;
import com.ssafy.refit.domain.user.dto.*;
import com.ssafy.refit.domain.user.entity.Role;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.domain.trade.entity.Trade;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import com.ssafy.refit.domain.user.entity.UserPreferenceStyle;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import com.ssafy.refit.domain.user.entity.UserPreferenceStyleId;
import com.ssafy.refit.domain.user.repository.UserPreferenceStyleRepository;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 사용자 서비스
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenService refreshTokenService;
    private final BodyTypeRepository bodyTypeRepository;
    private final UserPreferenceStyleRepository userPreferenceStyleRepository;
    private final StyleRepository styleRepository;
    private final TradeRepository tradeRepository;
    private final AvatarService avatarService;

    /**
     * 일반 회원가입
     */
    @Transactional
    public SignupResponse signup(SignupRequest request) {
        // 이메일 중복 검사
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("이미 사용 중인 이메일입니다.");
        }

        // 비밀번호 암호화
        String encodedPassword = passwordEncoder.encode(request.getPassword());

        // User 엔티티 생성
        User user = User.builder()
                .email(request.getEmail())
                .password(encodedPassword)
                .nickname(null) // 초기 가입 시 닉네임 없음 -> 온보딩 유도
                .role(Role.ROLE_USER)
                .build();

        // 저장
        User savedUser = userRepository.save(user);

        // 응답 DTO 반환
        return SignupResponse.from(savedUser);
    }

    /**
     * 일반 로그인
     */
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        // 이메일로 사용자 조회
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("이메일 또는 비밀번호가 일치하지 않습니다."));

        // 비밀번호 검증
        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("이메일 또는 비밀번호가 일치하지 않습니다.");
        }

        // JWT 토큰 생성
        String accessToken = jwtTokenProvider.createAccessToken(String.valueOf(user.getUserId()),
                user.getRole().name());
        String refreshToken = jwtTokenProvider.createRefreshToken(String.valueOf(user.getUserId()),
                user.getRole().name());

        // Refresh Token 저장
        refreshTokenService.saveRefreshToken(String.valueOf(user.getUserId()), refreshToken);

        // 프로필 완성도 체크
        boolean needsOnboarding = isProfileIncomplete(user);

        // 응답 DTO 반환
        return LoginResponse.builder()
                .accessToken(accessToken)
                .userId(user.getUserId())
                .email(user.getEmail())
                .nickname(user.getNickname())
                .needsOnboarding(needsOnboarding)
                .build();
    }

    /**
     * 프로필 완성도 체크 (성별, 키, 몸무게, 체형)
     */
    private boolean isProfileIncomplete(User user) {
        return user.getNickname() == null
                || user.getGender() == null
                || user.getHeight() == null
                || user.getWeight() == null
                || user.getBodyType() == null;
    }

    /**
     * 로그아웃
     */
    public void logout(String userId) {
        // Refresh Token 삭제
        refreshTokenService.deleteRefreshToken(userId);
    }

    /**
     * Access Token 갱신
     */
    @Transactional(readOnly = true)
    public TokenRefreshResponse refreshToken(String refreshToken) {
        // Refresh Token 검증
        if (!jwtTokenProvider.validateToken(refreshToken)) {
            // 토큰에서 사용자 ID 추출 시도 (만료된 토큰도 파싱 가능)
            String userId = null;
            try {
                userId = jwtTokenProvider.getUserPk(refreshToken);
            } catch (Exception e) {
                log.warn("[Refresh Token 검증 실패] 토큰 파싱 불가 - 토큰: {}...",
                    refreshToken.substring(0, Math.min(20, refreshToken.length())));
            }

            String errorMsg = String.format("[Refresh Token 검증 실패] 토큰 타입: Refresh Token, 사용자 ID: %s - 인증이 만료되었습니다. 다시 로그인 해주세요.",
                userId != null ? userId : "알 수 없음");
            log.warn(errorMsg);
            throw new IllegalArgumentException(errorMsg);
        }

        // Refresh Token에서 사용자 ID 추출
        String userId = jwtTokenProvider.getUserPk(refreshToken);

        // Redis에 저장된 Refresh Token과 비교
        if (!refreshTokenService.validateRefreshToken(userId, refreshToken)) {
            String errorMsg = String.format("[Refresh Token 검증 실패] 토큰 타입: Refresh Token, 사용자 ID: %s - Redis에 저장된 토큰과 일치하지 않습니다. 다시 로그인 해주세요.", userId);
            log.warn(errorMsg);
            throw new IllegalArgumentException(errorMsg);
        }

        // 사용자 조회
        User user = userRepository.findById(Integer.parseInt(userId))
                .orElseThrow(() -> {
                    String errorMsg = String.format("[사용자 조회 실패] 토큰 타입: Refresh Token, 사용자 ID: %s - 사용자를 찾을 수 없습니다.", userId);
                    log.warn(errorMsg);
                    return new IllegalArgumentException(errorMsg);
                });

        log.info("[Refresh Token 갱신 성공] 사용자 ID: {}", userId);

        // 새 Access Token 생성
        String newAccessToken = jwtTokenProvider.createAccessToken(userId, user.getRole().name());

        // 새 Refresh Token 생성 및 저장
        String newRefreshToken = jwtTokenProvider.createRefreshToken(userId, user.getRole().name());
        refreshTokenService.saveRefreshToken(userId, newRefreshToken);

        return TokenRefreshResponse.builder()
                .accessToken(newAccessToken)
                .userId(user.getUserId())
                .build();
    }

    /**
     * 이메일 사용 가능 여부 확인
     */
    @Transactional(readOnly = true)
    public boolean checkEmailAvailable(String email) {
        return !userRepository.existsByEmail(email);
    }

    /**
     * 닉네임 사용 가능 여부 확인
     */
    @Transactional(readOnly = true)
    public boolean checkNicknameAvailable(String nickname) {
        return !userRepository.existsByNickname(nickname);
    }

    /**
     * 이메일 존재 여부 확인
     */
    @Transactional(readOnly = true)
    public boolean checkEmailExists(String email) {
        return userRepository.existsByEmail(email);
    }

    /**
     * 사용자 프로필 조회
     * 
     * @param userId      조회할 사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     * @return 본인이면 전체 정보, 타인이면 공개 정보만
     */
    @Transactional(readOnly = true)
    public UserProfileResponse getUserProfile(Integer userId, String tokenUserId) {
        // 본인 프로필 여부 확인
        boolean isOwnProfile = tokenUserId != null && userId.equals(Integer.parseInt(tokenUserId));
        User user = userRepository.findByIdWithBodyType(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));

        return UserProfileResponse.from(user, isOwnProfile);
    }

    /**
     * 사용자 프로필 수정
     * 
     * @param userId      수정할 사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     * @param request     수정 요청 데이터
     * @return 수정된 프로필 정보
     */
    @Transactional
    public UserProfileResponse updateProfile(Integer userId, String tokenUserId, UpdateProfileRequest request) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 프로필만 수정할 수 있습니다.");
        }

        User user = userRepository.findByIdWithBodyType(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));

        // 닉네임 중복 확인 (변경하는 경우만)
        if (request.getNickname() != null && !request.getNickname().equals(user.getNickname())) {
            if (userRepository.existsByNickname(request.getNickname())) {
                throw new IllegalArgumentException("이미 사용 중인 닉네임입니다.");
            }
        }

        // BodyType 조회 (변경하는 경우만)
        BodyType bodyType = null;
        if (request.getBodyTypeId() != null) {
            bodyType = bodyTypeRepository.findById(request.getBodyTypeId())
                    .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 체형입니다."));
        }

        // 프로필 업데이트
        user.updateProfile(
                request.getNickname(),
                request.getGender(),
                request.getHeight(),
                request.getWeight(),
                bodyType);

        return UserProfileResponse.from(user, true);
    }

    /**
     * 사용자 선호 스타일 조회
     */
    @Transactional(readOnly = true)
    public UserPreferenceStylesResponse getUserPreferencesStyles(Integer userId, String tokenUserId) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 정보만 조회할 수 있습니다.");
        }

        // 선호 스타일 조회
        List<UserPreferenceStyle> styles = userPreferenceStyleRepository.findByIdUserId(userId);

        return UserPreferenceStylesResponse.from(styles);
    }

    /**
     * 사용자 선호 스타일 추가
     */
    @Transactional
    public void saveUserPreferenceStyles(Integer userId, String tokenUserId, List<Short> styleIds) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 요청이 아닙니다.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));

        if (styleIds != null && !styleIds.isEmpty()) {
            // 이미 저장된 스타일 조회
            List<UserPreferenceStyle> existingStyles = userPreferenceStyleRepository.findByIdUserId(userId);
            Set<Short> existingStyleIds = existingStyles.stream()
                    .map(ups -> ups.getStyle().getStyleId())
                    .collect(Collectors.toSet());

            // 새로 추가해야 할 스타일 ID만 필터링
            List<Short> newStyleIds = styleIds.stream()
                    .filter(id -> !existingStyleIds.contains(id))
                    .collect(Collectors.toList());

            // 저장할 새로운 스타일이 있는 경우만 실행
            if (!newStyleIds.isEmpty()) {
                // 새로운 스타일 조회
                List<Style> styles = styleRepository.findAllById(newStyleIds);

                // 존재하지 않는 스타일 ID가 있는지 확인
                if (styles.size() != newStyleIds.size()) {
                    throw new IllegalArgumentException("존재하지 않는 스타일이 포함되어 있습니다.");
                }

                // 새로운 선호 스타일 저장
                List<UserPreferenceStyle> newPreferences = styles.stream()
                        .map(style -> UserPreferenceStyle.builder()
                                .id(new UserPreferenceStyleId(userId, style.getStyleId()))
                                .user(user)
                                .style(style)
                                .build())
                        .collect(Collectors.toList());

                userPreferenceStyleRepository.saveAll(newPreferences);
            }
        }
    }

    /**
     * 사용자 선호 스타일 삭제 (다중 삭제 가능)
     */
    @Transactional
    public void deleteUserPreferenceStyles(Integer userId, String tokenUserId, List<Short> styleIds) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 정보가 아닙니다.");
        }

        if (styleIds != null && !styleIds.isEmpty()) {
            List<com.ssafy.refit.domain.user.entity.UserPreferenceStyleId> ids = styleIds.stream()
                    .map(styleId -> new com.ssafy.refit.domain.user.entity.UserPreferenceStyleId(userId, styleId))
                    .collect(java.util.stream.Collectors.toList());

            userPreferenceStyleRepository.deleteAllById(ids);
        }
    }

    /**
     * 비밀번호 변경
     * 
     * @param userId      사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     * @param request     비밀번호 변경 요청
     */
    @Transactional
    public void changePassword(Integer userId, String tokenUserId, ChangePasswordRequest request) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 비밀번호만 변경할 수 있습니다.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));

        // 비밀번호가 설정되지 않은 경우 (OAuth 계정)
        if (user.getPassword() == null) {
            throw new IllegalArgumentException("OAuth 계정은 비밀번호 변경이 불가능합니다.");
        }

        // 현재 비밀번호 확인
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("현재 비밀번호가 일치하지 않습니다.");
        }

        // 새 비밀번호가 현재 비밀번호와 동일한지 확인
        if (request.getCurrentPassword().equals(request.getNewPassword())) {
            throw new IllegalArgumentException("새 비밀번호는 현재 비밀번호와 달라야 합니다.");
        }

        // 비밀번호 변경
        String encodedNewPassword = passwordEncoder.encode(request.getNewPassword());
        user.changePassword(encodedNewPassword);
    }

    /**
     * 회원 탈퇴
     * 
     * @param userId      사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     * @param request     탈퇴 요청 (비밀번호)
     */
    @Transactional
    public void deleteAccount(Integer userId, String tokenUserId, DeleteAccountRequest request) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 계정만 탈퇴할 수 있습니다.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));

        // 일반 계정인 경우 비밀번호 확인 필수 -> 통합 계정인 경우 일반 회원가입의 비밀번호 확인
        /*
         * [User Request]: Password check disabled for simplified UX.
         * if (user.getPassword() != null) {
         * if (request.getPassword() == null || request.getPassword().isBlank()) {
         * throw new IllegalArgumentException("비밀번호를 입력해주세요.");
         * }
         * if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
         * throw new IllegalArgumentException("비밀번호가 일치하지 않습니다.");
         * }
         * }
         */

        // Refresh Token 삭제
        refreshTokenService.deleteRefreshToken(userId.toString());

        // 사용자 삭제 (연관 데이터도 함께 삭제됨)
        userRepository.delete(user);
    }

    /**
     * 사용자 아바타 URL 조회 (본인만)
     * 
     * @param userId      조회할 사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     * @return 아바타 URL 정보
     */
    @Transactional(readOnly = true)
    public AvatarResponse getUserAvatar(Integer userId, String tokenUserId) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 아바타만 조회할 수 있습니다.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 사용자입니다."));

        return AvatarResponse.builder()
                .userId(user.getUserId())
                .avatarUrl(user.getAvatarUrl())
                .build();
    }

    /**
     * 사용자 아바타 업데이트 (비동기)
     * 
     * @param userId       업데이트할 사용자 ID
     * @param tokenUserId  토큰에 저장된 사용자 ID
     * @param image        아바타 이미지 파일
     * @param realismLevel 사실성 레벨 (1: 낮음, 2: 중간, 3: 높음)
     */
    @Transactional
    public void updateAvatar(Integer userId, String tokenUserId, MultipartFile image, Float realismLevel) {
        // 권한 검증
        if (!userId.toString().equals(tokenUserId)) {
            throw new IllegalArgumentException("본인의 아바타만 수정할 수 있습니다.");
        }

        // realismLevel 유효성 검사
        if (realismLevel != null && (realismLevel < 1 || realismLevel > 3)) {
            throw new IllegalArgumentException("유사도의 값이 유효하지 않습니다.");
        }

        // 반올림 처리
        Integer roundedRealismLevel = (realismLevel == null) ? 2 : Math.round(realismLevel);

        // 이미지 파일 검증
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("이미지를 업로드해야 합니다.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        // 프로필 정보 검증 (아바타 생성에 필요한 필수 정보)
        if (user.getGender() == null || user.getHeight() == null
                || user.getWeight() == null || user.getBodyType() == null) {
            throw new IllegalArgumentException("아바타 생성을 위해 프로필 정보(성별, 키, 몸무게, 체형)가 필요합니다.");
        }

        avatarService.updateAvatarAsync(user, image, roundedRealismLevel);
    }

    /**
     * 사용자 아바타 삭제 (기본값으로 리셋)
     * - 성별에 따른 기본 아바타로 변경
     * 
     * @param userId      삭제할 사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     */
    @Transactional
    public void deleteAvatar(Integer userId, String tokenUserId) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 아바타만 삭제할 수 있습니다.");
        }

        // 사용자 정보 조회
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

        // 기본 아바타로 리셋
        user.resetAvatarToDefault();
        userRepository.save(user);
    }

    /**
     * 비밀번호 재설정 (임시 비밀번호 발급)
     */
    @Transactional
    public String resetPassword(String email) {
        // 사용자 조회
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 이메일입니다."));

        // 임시 비밀번호 생성 (8자리 영문+숫자)
        String tempPassword = generateTempPassword();

        // 비밀번호 암호화 후 저장
        user.changePassword(passwordEncoder.encode(tempPassword));

        return tempPassword;
    }

    /**
     * 임시 비밀번호 생성 (8자리 영문 대소문자 + 숫자)
     */
    private String generateTempPassword() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        StringBuilder temp = new StringBuilder();
        java.security.SecureRandom random = new java.security.SecureRandom();

        for (int i = 0; i < 8; i++) {
            temp.append(chars.charAt(random.nextInt(chars.length())));
        }

        return temp.toString();
    }

    /**
     * 사용자 구매 내역 조회
     */
    /**
     * 사용자 구매 내역 조회
     */
    public PageResponse<TradeHistoryResponse> getUserPurchaseHistory(Integer userId, String tokenUserId,
            TradeStatus status, Pageable pageable) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 정보가 아닙니다.");
        }

        Page<Trade> tradePage;
        if (status != null) {
            tradePage = tradeRepository.findByBuyerIdAndStatusOrderByCreatedAtDesc(userId, status.name(), pageable);
        } else {
            tradePage = tradeRepository.findByBuyerIdOrderByCreatedAtDesc(userId, pageable);
        }

        List<TradeHistoryResponse> content = tradePage.getContent().stream()
                .map(trade -> {
                    // 탈퇴한 판매자 처리
                    String sellerNickname = trade.getSeller() != null 
                        ? trade.getSeller().getNickname() 
                        : "탈퇴한 회원";
                    return TradeHistoryResponse.from(trade, sellerNickname);
                })
                .collect(Collectors.toList());

        return PageResponse.of(new PageImpl<>(content, pageable, tradePage.getTotalElements()));
    }

    /**
     * 사용자 판매 내역 조회
     */
    public PageResponse<TradeHistoryResponse> getUserSalesHistory(Integer userId, String tokenUserId,
            TradeStatus status, Pageable pageable) {
        // 본인 확인
        if (!userId.equals(Integer.parseInt(tokenUserId))) {
            throw new IllegalArgumentException("본인의 정보가 아닙니다.");
        }

        Page<Trade> tradePage;
        if (status != null) {
            tradePage = tradeRepository.findBySellerIdAndStatusOrderByCreatedAtDesc(userId, status.name(), pageable);
        } else {
            tradePage = tradeRepository.findBySellerIdOrderByCreatedAtDesc(userId, pageable);
        }

        List<TradeHistoryResponse> content = tradePage.getContent().stream()
                .map(trade -> {
                    // 탈퇴한 구매자 처리
                    String buyerNickname = trade.getBuyer() != null 
                        ? trade.getBuyer().getNickname() 
                        : "탈퇴한 회원";
                    return TradeHistoryResponse.from(trade, buyerNickname);
                })
                .collect(Collectors.toList());

        return PageResponse.of(new PageImpl<>(content, pageable, tradePage.getTotalElements()));
    }
}
