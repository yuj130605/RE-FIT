package com.ssafy.refit.domain.fitting.controller;

import com.ssafy.refit.domain.fitting.dto.request.FittingRequest;
import com.ssafy.refit.domain.fitting.dto.response.FittingJobResponse;
import com.ssafy.refit.domain.fitting.dto.response.FittingResponse;
import com.ssafy.refit.domain.fitting.service.FittingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/fittings")
public class FittingController {

        private final FittingService fittingService;

        // ============================================================
        // 비동기 피팅 API (권장)
        // ============================================================

        /**
         * 피팅 작업 생성
         * 즉시 jobId를 반환하고, 백그라운드에서 AI 처리 시작
         */
        @PostMapping("/jobs")
        public ResponseEntity<FittingJobResponse> createJob(
                        @AuthenticationPrincipal String userId,
                        @RequestBody FittingRequest request) {
                Integer uId = Integer.valueOf(userId);
                log.info("피팅 작업 생성 요청 - userId: {}, clothesIds: {}", uId, request.getClothesIds());
                return ResponseEntity.ok(
                                fittingService.createJob(uId, request.getClothesIds()));
        }

        /**
         * 피팅 작업 상태 조회
         * 폴링을 통해 작업 완료 여부 확인
         */
        @GetMapping("/jobs/{jobId}")
        public ResponseEntity<FittingJobResponse> getJobStatus(
                        @AuthenticationPrincipal String userId,
                        @PathVariable Long jobId) {
                Integer uId = Integer.valueOf(userId);
                return ResponseEntity.ok(
                                fittingService.getJobStatus(jobId, uId));
        }

        /**
         * 피팅 이력 조회
         */
        @GetMapping("/jobs")
        public ResponseEntity<List<FittingJobResponse>> getJobHistory(
                        @AuthenticationPrincipal String userId) {
                Integer uId = Integer.valueOf(userId);
                return ResponseEntity.ok(
                                fittingService.getJobHistory(uId));
        }

        /**
         * 진행 중인 작업 조회
         * 페이지 재진입 시 진행 중인 작업이 있는지 확인
         */
        @GetMapping("/jobs/active")
        public ResponseEntity<FittingJobResponse> getActiveJob(
                        @AuthenticationPrincipal String userId) {
                Integer uId = Integer.valueOf(userId);
                FittingJobResponse activeJob = fittingService.getActiveJob(uId);
                if (activeJob == null) {
                        return ResponseEntity.noContent().build();
                }
                return ResponseEntity.ok(activeJob);
        }

        // ============================================================
        // 기존 동기 API (Deprecated, 호환성 유지용),
        // ============================================================

        /**
         * @deprecated 비동기 API 사용 권장: POST /jobs → GET /jobs/{jobId}
         */
        @Deprecated
        @PostMapping(value = "/simulate", produces = "application/json")
        public ResponseEntity<FittingResponse> simulate(
                        @AuthenticationPrincipal String userId,
                        @RequestBody FittingRequest request) {
                Integer uId = Integer.valueOf(userId);
                log.warn("Deprecated API 호출: /simulate - userId: {}", uId);
                return ResponseEntity.ok(
                                fittingService.simulate(uId, request.getClothesIds()));
        }
}
