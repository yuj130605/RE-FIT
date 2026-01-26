package com.ssafy.refit.domain.user.service;

import com.ssafy.refit.common.jwt.JwtTokenProvider;
import com.ssafy.refit.common.jwt.RefreshTokenService;
import com.ssafy.refit.domain.common.entity.BodyType;
import com.ssafy.refit.domain.common.repository.BodyTypeRepository;
import com.ssafy.refit.domain.user.dto.*;
import com.ssafy.refit.domain.user.entity.Role;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    /**
     * 일반 회원가입
     */
    @Transactional
    public SignupResponse signup(SignupRequest request) {
        // 이메일 중복 검사
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("이미 사용 중인 이메일입니다.");
        }

        // 닉네임 중복 검사
        if (userRepository.existsByNickname(request.getNickname())) {
            throw new IllegalArgumentException("이미 사용 중인 닉네임입니다.");
        }

        // 비밀번호 암호화
        String encodedPassword = passwordEncoder.encode(request.getPassword());

        // User 엔티티 생성
        User user = User.builder()
                .email(request.getEmail())
                .password(encodedPassword)
                .nickname(request.getNickname())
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
        String accessToken = jwtTokenProvider.createAccessToken(String.valueOf(user.getUserId()));
        String refreshToken = jwtTokenProvider.createRefreshToken(String.valueOf(user.getUserId()));

        // Refresh Token 저장
        refreshTokenService.saveRefreshToken(String.valueOf(user.getUserId()), refreshToken);

        // 응답 DTO 반환
        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .userId(user.getUserId())
                .email(user.getEmail())
                .nickname(user.getNickname())
                .build();
    }

    /**
     * 로그아웃
     */
    public void logout(String userId) {
        // Refresh Token 삭제
        refreshTokenService.deleteRefreshToken(userId);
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
     * @param userId 조회할 사용자 ID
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
     * @param userId 수정할 사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     * @param request 수정 요청 데이터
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
                bodyType
        );

        return UserProfileResponse.from(user, true);
    }

    /**
     * 비밀번호 변경
     * @param userId 사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     * @param request 비밀번호 변경 요청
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
     * @param userId 사용자 ID
     * @param tokenUserId 토큰에 저장된 사용자 ID
     * @param request 탈퇴 요청 (비밀번호)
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
        if (user.getPassword() != null) {
            if (request.getPassword() == null || request.getPassword().isBlank()) {
                throw new IllegalArgumentException("비밀번호를 입력해주세요.");
            }
            if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
                throw new IllegalArgumentException("비밀번호가 일치하지 않습니다.");
            }
        }

        // Refresh Token 삭제
        refreshTokenService.deleteRefreshToken(userId.toString());

        // 사용자 삭제 (연관 데이터도 함께 삭제됨)
        userRepository.delete(user);
    }

    /**
     * 사용자 아바타 URL 조회 (본인만)
     * @param userId 조회할 사용자 ID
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
}
