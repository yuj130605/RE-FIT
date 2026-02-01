package com.ssafy.refit.domain.client;

import com.ssafy.refit.domain.client.dto.ClosetAnalyzeRequestDto;
import com.ssafy.refit.domain.client.dto.ClosetAnalyzeResponseDto;
import com.ssafy.refit.domain.client.dto.MarketMetadataUpdateRequestDto;
import com.ssafy.refit.domain.client.dto.MarketMetadataUpdateResponseDto;
import com.ssafy.refit.domain.client.dto.AiFittingRequestDto;
import com.ssafy.refit.domain.client.dto.AiFittingResponseDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * 통합 AI 서버 HTTP 클라이언트
 * - /api/v1/closet/analyze: 옷 분석
 * - /api/v1/fitting/simulate: 피팅 시뮬레이션
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AiClient {

    private final WebClient aiWebClient;

    @Value("${ai.server.max-retries:3}")
    private int maxRetries;

    // ============================================================
    // Closet Analyze API
    // ============================================================

    /**
     * AI 서버에 옷 분석 요청
     * 지수 백오프로 최대 3회 재시도
     */
    public ClosetAnalyzeResponseDto analyzeCloset(Integer clothesId, String imageUrl,
            String majorCategory, String subCategory, Boolean isPrivate) {

        ClosetAnalyzeRequestDto request = ClosetAnalyzeRequestDto.builder()
                .clothesId(clothesId)
                .imageUrl(imageUrl)
                .majorCategory(majorCategory)
                .subCategory(subCategory)
                .isPrivate(isPrivate)
                .build();

        return executeWithRetry(
                "/api/v1/closet/analyze",
                org.springframework.http.HttpMethod.POST,
                request,
                ClosetAnalyzeResponseDto.class,
                "옷 분석",
                "clothesId: " + clothesId);
    }

    // ============================================================
    // Fitting Simulate API
    // ============================================================

    /**
     * AI 서버에 피팅 시뮬레이션 요청
     * 지수 백오프로 최대 3회 재시도
     */
    public AiFittingResponseDto simulateFitting(AiFittingRequestDto request) {
        return executeWithRetry(
                "/api/v1/fitting/simulate",
                org.springframework.http.HttpMethod.POST,
                request,
                AiFittingResponseDto.class,
                "피팅 시뮬레이션",
                "avatarImgUrl: " + request.getAvatarImgUrl());
    }

    // ============================================================
    // 공통 재시도 로직
    // ============================================================

    // ============================================================
    // Market Metadata Update API
    // ============================================================

    /**
     * AI 서버에 마켓 아이템 메타데이터 수정 요청
     * 지수 백오프로 최대 3회 재시도
     */
    public MarketMetadataUpdateResponseDto updateMarketMetadata(Integer clothesId,
            MarketMetadataUpdateRequestDto request) {
        return executeWithRetry(
                "/api/v1/market/" + clothesId + "/metadata",
                org.springframework.http.HttpMethod.PATCH,
                request,
                MarketMetadataUpdateResponseDto.class,
                "메타데이터 수정",
                "clothesId: " + clothesId);
    }

    // ============================================================
    // 공통 재시도 로직
    // ============================================================

    private <REQ, RES> RES executeWithRetry(String uri, org.springframework.http.HttpMethod method, REQ request,
            Class<RES> responseType,
            String operationName, String logContext) {

        int attempt = 0;
        long backoffMs = 1000; // 1초부터 시작

        while (attempt < maxRetries) {
            try {
                attempt++;
                log.info("{} 요청 시도 {}/{} - {}", operationName, attempt, maxRetries, logContext);

                RES response = aiWebClient.method(method)
                        .uri(uri)
                        .contentType(MediaType.APPLICATION_JSON)
                        .bodyValue(request)
                        .retrieve()
                        .bodyToMono(responseType)
                        .block(); // 동기 호출

                log.info("{} 성공 - {}", operationName, logContext);
                return response;

            } catch (Exception e) {
                log.warn("{} 실패 (시도 {}/{}) - {}, error: {}",
                        operationName, attempt, maxRetries, logContext, e.getMessage());

                if (attempt >= maxRetries) {
                    throw new RuntimeException(operationName + " 최종 실패 - " + logContext, e);
                }

                // 지수 백오프 대기
                try {
                    Thread.sleep(backoffMs);
                    backoffMs *= 2; // 1s → 2s → 4s
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw new RuntimeException(operationName + " 중 인터럽트 발생", ie);
                }
            }
        }

        throw new RuntimeException(operationName + " 실패 - 예상치 못한 오류");
    }
}
