package com.ssafy.refit.domain.user.service;

import com.ssafy.refit.domain.metadata.util.ImageCompressUtil;
import com.ssafy.refit.domain.notification.entity.NotificationType;
import com.ssafy.refit.domain.notification.service.NotificationService;
import com.ssafy.refit.domain.user.dto.AiAvatarRequest;
import com.ssafy.refit.domain.user.dto.AiAvatarResponse;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.client.WebClient;

import java.io.IOException;
import java.util.Base64;

@Slf4j
@Service
@RequiredArgsConstructor
public class AvatarService {

    private final WebClient aiWebClient;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Async("avatarTaskExecutor")
    @Transactional
    public void updateAvatarAsync(User user, MultipartFile image, Integer realismLevel) {
        log.info("아바타 생성 비동기 처리 시작 - userId: {}, realismLevel: {}", user.getUserId(), realismLevel);

        try {

            // 이미지 리사이즈 및 base64 인코딩
            String imgBase64 = resizeAndEncodeImage(image);

            // AI 서버로 요청 준비
            AiAvatarRequest aiRequest = AiAvatarRequest.of(user, imgBase64, realismLevel);

            // 디버깅: 요청 데이터 로깅
            log.debug("AI 서버 요청 - userId: {}, gender: {}, height: {}, weight: {}, realismLevel: {}, imageLength: {}", 
                    aiRequest.getUserId(), aiRequest.getGender(), aiRequest.getHeight(), 
                    aiRequest.getWeight(), aiRequest.getRealismLevel(),
                    aiRequest.getImgBase64() != null ? aiRequest.getImgBase64().length() : 0);

            // AI 서버 호출
            AiAvatarResponse aiResponse = aiWebClient.post()
                    .uri("/api/v1/avatar/generate")
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(aiRequest)
                    .retrieve()
                    .onStatus(status -> status.is4xxClientError() || status.is5xxServerError(),
                            clientResponse -> clientResponse.bodyToMono(String.class)
                                    .map(errorBody -> {
                                        log.error("AI 서버 에러 응답 - status: {}, body: {}", 
                                                clientResponse.statusCode(), errorBody);
                                        return new RuntimeException("AI server error: " + errorBody);
                                    }))
                    .bodyToMono(AiAvatarResponse.class)
                    .block();

            if (aiResponse == null || aiResponse.getAvatarImgUrl() == null) {
                log.error("AI 서버 응답이 null입니다 - userId: {}", user.getUserId());
                return;
            }

            // DB 업데이트
            user.updateAvatarImg(aiResponse.getAvatarImgUrl());
            userRepository.save(user);

            log.debug("아바타 업데이트 완료 - userId: {}, avatarImgUrl: {}", user.getUserId(), aiResponse.getAvatarImgUrl());

            // 사용자에게 완료 알림 전송
            notificationService.createNotification(
                    user.getUserId(),
                    NotificationType.AVATAR_COMPLETE,
                    "가상 아바타 생성 완료",
                    "가상 아바타가 생성되었습니다.",
                    null
            );
            log.info("아바타 생성 완료 알림 전송 - userId: {}", user.getUserId());

        } catch (Exception e) {
            log.error("아바타 생성 중 오류 발생 - userId: {}, error: {}", user.getUserId(), e.getMessage(), e);
        }
    }

    /**
     * 이미지 리사이즈 및 base64 인코딩
     * - 긴 축을 1000px로 제한
     * - 비율 유지
     */
    private String resizeAndEncodeImage(org.springframework.web.multipart.MultipartFile image) throws IOException {
        byte[] compressedBytes = ImageCompressUtil.compressToJpeg(
                image.getBytes(),
                1000,  // 긴 축 최대 1000px
                0.8f   // 품질 80%
        );

        String base64 = Base64.getEncoder().encodeToString(compressedBytes);
        return base64;
    }
}
