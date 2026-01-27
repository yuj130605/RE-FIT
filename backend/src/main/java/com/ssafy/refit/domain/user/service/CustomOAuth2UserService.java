package com.ssafy.refit.domain.user.service;

import com.ssafy.refit.domain.user.entity.Role;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class CustomOAuth2UserService extends DefaultOAuth2UserService {

    private final UserRepository userRepository;

    @Override
    @Transactional
    public OAuth2User loadUser(OAuth2UserRequest userRequest) throws OAuth2AuthenticationException {
        // 소셜 서비스에서 유저 정보 가져오기
        OAuth2User oAuth2User = super.loadUser(userRequest);

        // 서비스 구분 (google, kakao)
        String registrationId = userRequest.getClientRegistration().getRegistrationId();

        // 유저 정보 추출
        Map<String, Object> attributes = oAuth2User.getAttributes();

        String providerId = "";
        String email = "";

        // 로그인 처리
        if ("google".equals(registrationId)) {
            providerId = String.valueOf(attributes.get("sub")); // 구글의 고유 ID
            email = (String) attributes.get("email");
            // name = (String) attributes.get("name"); // 닉네임 랜덤 생성으로 변경되어 미사용
        } else if ("kakao".equals(registrationId)) {
            // 카카오는 id가 숫자(Long)로 옴 -> String 변환
            providerId = String.valueOf(attributes.get("id"));
            
            // 이메일과 닉네임은 'kakao_account'라는 Map 안에 있음
            Map<String, Object> kakaoAccount = (Map<String, Object>) attributes.get("kakao_account");
            Map<String, Object> profile = (Map<String, Object>) kakaoAccount.get("profile");

            email = (String) kakaoAccount.get("email");
            // name = (String) profile.get("nickname"); // 닉네임 랜덤 생성으로 변경되어 미사용
        }

        log.debug("로그인 시도 - Provider: {}, ID: {}", registrationId, providerId);
        
        // DB 저장 또는 조회
        User user = saveOrUpdate(registrationId, providerId, email);

        // SecurityContext에 저장할 객체 반환
        return new DefaultOAuth2User(Collections.singleton(new SimpleGrantedAuthority(user.getRole().name())), attributes,
                "google".equals(registrationId) ? "sub" : "id" // userNameAttributeName (PK 역할, google은 sub, kakao는 id)
        );
    }

    private User saveOrUpdate(String provider, String providerId, String email) {
        // provider_id로 유저 조회
        Optional<User> optionalUser = userRepository.findByProviderId(providerId);

        // [로그인]
        if (optionalUser.isPresent()) {
            User user = optionalUser.get();
            log.debug("소셜 로그인 성공 (기존 연동 계정): {}", user.getUserId());
            return user;
        }

        // 연동된 계정이 없다면, 이메일로 기존 가입자가 있는지 확인 (계정 통합)
        Optional<User> userByEmail = userRepository.findByEmail(email);
        
        // [계정 통합]
        if (userByEmail.isPresent()) {
            User user = userByEmail.get();
            // 일반 가입된 계정에 소셜 정보 추가
            log.debug("소셜 계정 연동 진행: {}", email);
            
            // 기존 정보에 소셜 정보 업데이트
            user.updateSocialInfo(provider, providerId);
            userRepository.save(user); // 변경사항 저장
            
            return user; 
        }
        
        // [신규 가입]
        // 닉네임 생성 (이름 미사용, 랜덤 생성)
        // ex) google_a1b2c3d4...
        String uuid = UUID.randomUUID().toString().replace("-", "");
        // provider(max 10) + "_" (1) + uuid(32) = 약 43자 (50자 이내)
        String nickname = provider + "_" + uuid;

        // 길이 제한 방어 코드
        if (nickname.length() > 50) {
            nickname = nickname.substring(0, 50);
        }

        // 중복 방지 방어 코드
        while(userRepository.existsByNickname(nickname)) {
           String newUuid = UUID.randomUUID().toString().replace("-", "");
           nickname = provider + "_" + newUuid;
           if (nickname.length() > 50) {
               nickname = nickname.substring(0, 50);
           }
        }

        User user = User.builder()
                .email(email)
                .password(null) // 소셜 로그인은 비번 없음
                .nickname(nickname)
                .role(Role.ROLE_USER) // 기본 유저
                .provider(provider)
                .providerId(providerId)
                .build();

        userRepository.save(user);
        log.debug("소셜 신규 회원 가입 완료: {}", user.getEmail());

        return user;
        
    }
}
