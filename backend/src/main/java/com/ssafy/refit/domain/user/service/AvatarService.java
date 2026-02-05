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
    private final AvatarQueueService avatarQueueService;

    @Async("avatarTaskExecutor")
    public void updateAvatarAsync(User user, MultipartFile image, Integer realismLevel) {
        log.info("아바타 생성 요청 접수 (Redis Queue 등록) - userId: {}, realismLevel: {}", user.getUserId(), realismLevel);

        try {
            // 1. 이미지 리사이즈 및 base64 인코딩
            String base64Image = resizeAndEncodeImage(image);

            // 2. Redis Queue에 등록 (이미지 저장 + 작업 등록)
            avatarQueueService.enqueueAvatarGeneration(user, base64Image, realismLevel);

            log.info("아바타 생성 작업 큐 등록 완료 - userId: {}", user.getUserId());

        } catch (Exception e) {
            log.error("아바타 생성 요청 등록 실패 - userId: {}, error: {}", user.getUserId(), e.getMessage(), e);
        }
    }

    /**
     * [STEP 2] 워커(Worker)가 호출하는 실질적 AI 처리 로직
     * - Redis에서 Base64 이미지를 받아 AI 서버 호출
     * - 별도의 트랜잭션으로 결과 저장
     */
    public void processJobFromQueue(Integer userId, String base64Image, Integer realismLevel) {
        log.info("Worker 아바타 처리 시작 - userId: {}", userId);

        try {
            // 사용자 정보 조회 (엔티티가 필요함)
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

            // AI 서버로 요청 준비
            AiAvatarRequest aiRequest = AiAvatarRequest.of(user, base64Image, realismLevel);

            log.debug("AI 서버 요청 - userId: {}, realismLevel: {}", aiRequest.getUserId(), aiRequest.getRealismLevel());

            // AI 서버 호출 (오래 걸림, 트랜잭션 없음)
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

            // DB 업데이트 (트랜잭션 분리)
            // 워커 스레드에서 실행되므로 self-invocation 불필요하지만,
            // 기존 메서드 재활용을 위해 호출
            completeAvatarGeneration(user.getUserId(), aiResponse.getAvatarImgUrl());

            log.info("아바타 생성 및 DB 저장 완료 - userId: {}", userId);

            // 사용자에게 완료 알림 전송
            notificationService.createNotification(
                    user.getUserId(),
                    NotificationType.AVATAR_COMPLETE,
                    "가상 아바타 생성 완료",
                    "가상 아바타가 생성되었습니다.",
                    (Integer) null);

            log.info("아바타 생성 완료 알림 전송 - userId: {}", userId);

        } catch (Exception e) {
            log.error("아바타 생성 작업 처리 중 오류 - userId: {}, error: {}", userId, e.getMessage(), e);
        }
    }

    /**
     * 아바타 생성 완료 후 DB 업데이트 (트랜잭션)
     */
    @Transactional
    public void completeAvatarGeneration(Integer userId, String avatarUrl) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));
        user.updateAvatarImg(avatarUrl);
        // userRepository.save(user); // Dirty Checking으로 자동 저장됨
    }

    private String resizeAndEncodeImage(MultipartFile image) throws IOException {
        byte[] compressedBytes = ImageCompressUtil.compressToJpeg(
                image.getBytes(),
                1000,
                0.8f);
        return Base64.getEncoder().encodeToString(compressedBytes);
    }
}
