package com.ssafy.refit.domain.fitting.service;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.client.AiClient;
import com.ssafy.refit.domain.client.dto.ClothingItem;
import com.ssafy.refit.domain.client.dto.AiFittingRequestDto;
import com.ssafy.refit.domain.client.dto.AiFittingResponseDto;
import com.ssafy.refit.domain.fitting.dto.response.FittingJobResponse;
import com.ssafy.refit.domain.fitting.dto.response.FittingResponse;
import com.ssafy.refit.domain.fitting.entity.FittingJob;
import com.ssafy.refit.domain.fitting.entity.FittingJobClothes;
import com.ssafy.refit.domain.fitting.entity.FittingJobStatus;
import com.ssafy.refit.domain.fitting.repository.FittingJobRepository;
import com.ssafy.refit.domain.notification.entity.NotificationType;
import com.ssafy.refit.domain.notification.service.NotificationService;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class FittingService {

        private final UserRepository userRepository;
        private final ClothesRepository clothesRepository;
        private final FittingJobRepository fittingJobRepository;
        private final AiClient aiClient;
        private final NotificationService notificationService;
        private final org.springframework.beans.factory.ObjectProvider<FittingService> fittingServiceProvider;
        private final org.springframework.data.redis.core.RedisTemplate<String, Object> redisTemplateForObject;
        private static final String QUEUE_NAME = "queue:fitting";

        // ============================================================
        // 비동기 피팅 API
        // ============================================================

        /**
         * 피팅 작업 생성 (즉시 반환)
         * 작업 생성 후 비동기로 AI 처리 시작
         */
        @Transactional
        public FittingJobResponse createJob(Integer userId, List<Integer> clothesIds) {
                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                // Clothes 엔티티 조회
                List<Clothes> clothesList = clothesIds.stream()
                                .map(id -> clothesRepository.findById(id)
                                                .orElseThrow(() -> new IllegalArgumentException(
                                                                "의류를 찾을 수 없습니다. (ID: " + id + ")")))
                                .toList();

                // FittingJob 생성
                FittingJob job = FittingJob.builder()
                                .user(user)
                                .avatarUrl(user.getAvatarUrl())
                                .status(FittingJobStatus.PENDING)
                                .build();

                fittingJobRepository.save(job);

                // 옷 연결
                for (Clothes clothes : clothesList) {
                        FittingJobClothes jobClothes = FittingJobClothes.create(job, clothes);
                        job.addClothes(jobClothes);
                }

                fittingJobRepository.save(job);

                log.info("피팅 작업 생성 완료 - jobId: {}, userId: {}, clothesCount: {}",
                                job.getId(), userId, clothesIds.size());

                // 3. Redis Queue에 작업 등록 (트랜잭션 커밋 후 실행)
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                                startFittingJobQueue(job.getId());
                        }
                });

                return FittingJobResponse.created(job.getId());
        }

        /**
         * 피팅 작업 상태 조회
         */
        @Transactional(readOnly = true)
        public FittingJobResponse getJobStatus(Long jobId, Integer userId) {
                FittingJob job = fittingJobRepository.findByIdAndUserUserId(jobId, userId)
                                .orElseThrow(() -> new IllegalArgumentException("피팅 작업을 찾을 수 없습니다."));

                return FittingJobResponse.from(job);
        }

        /**
         * 사용자의 피팅 이력 조회
         */
        @Transactional(readOnly = true)
        public List<FittingJobResponse> getJobHistory(Integer userId) {
                return fittingJobRepository.findByUserUserIdOrderByCreatedAtDesc(userId)
                                .stream()
                                .map(FittingJobResponse::from)
                                .toList();
        }

        /**
         * 사용자의 진행 중인 작업 조회
         */
        public FittingJobResponse getActiveJob(Integer userId) {
                List<FittingJob> activeJobs = fittingJobRepository.findActiveJobByUserId(userId);

                if (activeJobs.isEmpty()) {
                        return null;
                }

                // 여러 개가 있어도 가장 최신 작업(첫 번째)만 반환
                return FittingJobResponse.from(activeJobs.get(0));
        }

        /**
         * 피팅 작업 큐 등록 (Producer)
         * 기존 @Async 로직을 대체함
         */
        @SuppressWarnings("null")
        public void startFittingJobQueue(Long jobId) {
                try {
                        redisTemplateForObject.opsForList().rightPush(QUEUE_NAME, jobId.toString());
                        log.info("피팅 작업 큐 등록 완료 - jobId: {}", jobId);
                } catch (Exception e) {
                        log.error("피팅 작업 큐 등록 실패 - jobId: {}", jobId, e);
                        throw new RuntimeException("피팅 작업 등록 실패", e);
                }
        }

        /**
         * 워커(Worker)가 호출하는 실질적 처리 로직
         */
        public void processJobFromQueue(Long jobId) {
                log.info("피팅 작업 비동기 처리 시작 (Worker) - jobId: {}", jobId);

                try {
                        FittingService self = fittingServiceProvider.getObject();

                        // 1. 상태 변경 및 데이터 조회 (별도 트랜잭션)
                        AiFittingRequestDto aiRequest = self.startFittingJob(jobId);

                        // 2. AI 서버 호출 (오래 걸림, 트랜잭션 없음)
                        log.info("AI 서버 호출 시작 - jobId: {}", jobId);
                        AiFittingResponseDto aiResponse = aiClient.simulateFitting(aiRequest);
                        log.info("AI 서버 호출 완료 - jobId: {}", jobId);

                        // 3. 결과 저장 (별도 트랜잭션)
                        self.completeFittingJob(jobId, aiResponse.getResultImageUrl());

                } catch (Exception e) {
                        log.error("피팅 작업 실패 - jobId: {}", jobId, e);
                        try {
                                fittingServiceProvider.getObject().failFittingJob(jobId, e.getMessage());
                        } catch (Exception ex) {
                                log.error("실패 상태 업데이트 중 오류 발생", ex);
                        }
                }
        }

        @Transactional(propagation = Propagation.REQUIRES_NEW)
        public AiFittingRequestDto startFittingJob(Long jobId) {
                FittingJob job = fittingJobRepository.findById(jobId)
                                .orElseThrow(() -> new RuntimeException("피팅 작업을 찾을 수 없습니다: " + jobId));

                // 1. 상태를 PROCESSING으로 변경
                job.startProcessing();
                fittingJobRepository.save(job);

                // 2. AI용 DTO 생성
                List<ClothingItem> items = job.getClothesList().stream()
                                .map(jc -> new ClothingItem(
                                                jc.getClothes().getCategory().getCategory(),
                                                jc.getClothes().getImageUrl()))
                                .toList();

                return new AiFittingRequestDto(
                                job.getAvatarUrl(), items);
        }

        @Transactional(propagation = Propagation.REQUIRES_NEW)
        public void completeFittingJob(Long jobId, String resultUrl) {
                FittingJob job = fittingJobRepository.findById(jobId)
                                .orElseThrow(() -> new RuntimeException("피팅 작업을 찾을 수 없습니다: " + jobId));

                // 4. 결과 저장
                job.complete(resultUrl);
                fittingJobRepository.save(job);

                // 5. 사용자에게 피팅 완료 알림 전송
                notificationService.createNotification(
                                job.getUser().getUserId(),
                                NotificationType.FITTING_COMPLETE,
                                "가상 피팅 완료",
                                "가상 피팅이 완료되었습니다.",
                                jobId);

                log.info("피팅 작업 완료 - jobId: {}, resultUrl: {}", jobId, resultUrl);
        }

        @Transactional(propagation = Propagation.REQUIRES_NEW)
        public void failFittingJob(Long jobId, String message) {
                FittingJob job = fittingJobRepository.findById(jobId)
                                .orElseThrow(() -> new RuntimeException("피팅 작업을 찾을 수 없습니다: " + jobId));
                job.fail(message);
                fittingJobRepository.save(job);
        }

        // ============================================================
        // 기존 동기 API (Deprecated, 호환성 유지용)
        // ============================================================

        /**
         * @deprecated 비동기 API 사용 권장: createJob() + getJobStatus()
         */
        @Deprecated
        public FittingResponse simulate(int userId, List<Integer> clothesIds) {

                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                // Clothes 엔티티 조회
                List<Clothes> clothesList = clothesIds.stream()
                                .map(id -> clothesRepository.findById(id)
                                                .orElseThrow(() -> new IllegalArgumentException(
                                                                "의류를 찾을 수 없습니다. (ID: " + id + ")")))
                                .toList();

                // AI용 DTO로 변환
                List<ClothingItem> items = clothesList.stream()
                                .map(clothes -> new ClothingItem(
                                                clothes.getCategory().getCategory(),
                                                clothes.getImageUrl()))
                                .toList();

                // AI 서버 요청 DTO 생성
                AiFittingRequestDto aiRequest = new AiFittingRequestDto(
                                user.getAvatarUrl(), items);

                // AI 서버 호출
                AiFittingResponseDto aiResponse = aiClient.simulateFitting(aiRequest);

                // 응답 반환
                return new FittingResponse(aiResponse.getResultImageUrl());
        }

}
