package com.ssafy.refit.domain.clothes.event;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.refit.domain.client.AiClient;
import com.ssafy.refit.domain.client.dto.ClosetAnalyzeResponseDto;
import com.ssafy.refit.domain.clothes.entity.AnalysisStatus;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.product.entity.ClothesMusinsaMatch;
import com.ssafy.refit.domain.product.entity.ClothesMusinsaMatchId;
import com.ssafy.refit.domain.product.entity.MusinsaProduct;
import com.ssafy.refit.domain.product.repository.ClothesMusinsaMatchRepository;
import com.ssafy.refit.domain.product.repository.MusinsaProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.List;
import java.util.Optional;
import com.ssafy.refit.domain.clothes.event.ClothesUpdatedEvent;

/**
 * AI 분석 이벤트 리스너
 * 옷 등록 후 트랜잭션 커밋 완료 시 비동기로 AI 분석 수행
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AiAnalysisListener {

    private final AiClient aiClient;
    private final ClothesRepository clothesRepository;
    private final ClothesMusinsaMatchRepository matchRepository;
    private final MusinsaProductRepository musinsaProductRepository;
    private final ObjectMapper objectMapper;

    @Async("aiAnalysisExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onClothesCreated(ClothesCreatedEvent event) {
        Integer clothesId = event.getClothesId();
        log.info("AI 분석 시작 - clothesId: {}", clothesId);

        try {
            // 1. 상태를 PROCESSING으로 변경
            updateAnalysisStatus(clothesId, AnalysisStatus.PROCESSING);

            // 2. AI 서버 호출 (재시도 포함)
            ClosetAnalyzeResponseDto response = aiClient.analyzeCloset(
                    clothesId,
                    event.getImageUrl(),
                    event.getMajorCategory(),
                    event.getSubCategory(),
                    event.getIsPrivate());

            // 3. 결과 저장
            saveAnalysisResult(clothesId, response);

            // 4. ChromaDB 저장 결과 확인
            if (Boolean.FALSE.equals(response.getChromadbSaved())) {
                log.warn("ChromaDB 저장 실패 (AI 서버에서 3회 재시도 후 실패) - clothesId: {}", clothesId);
                // 필요 시 여기서 추가 처리 (예: 재시도 큐 추가)
            }

            // 5. 상태를 COMPLETED로 변경
            updateAnalysisStatus(clothesId, AnalysisStatus.COMPLETED);
            log.info("AI 분석 완료 - clothesId: {}", clothesId);

        } catch (Exception e) {
            log.error("AI 분석 실패 - clothesId: {}", clothesId, e);
            updateAnalysisStatus(clothesId, AnalysisStatus.FAILED);
        }
    }

    private void updateAnalysisStatus(Integer clothesId, AnalysisStatus status) {
        clothesRepository.findById(clothesId).ifPresent(clothes -> {
            clothes.updateAnalysisStatus(status);
            clothesRepository.save(clothes);
        });
    }

    private void saveAnalysisResult(Integer clothesId, ClosetAnalyzeResponseDto response) {
        Clothes clothes = clothesRepository.findById(clothesId)
                .orElseThrow(() -> new RuntimeException("옷을 찾을 수 없습니다: " + clothesId));

        // 1. 임베딩 저장
        if (response.getEmbeddedVector() != null && !response.getEmbeddedVector().isEmpty()) {
            try {
                String embeddingJson = objectMapper.writeValueAsString(response.getEmbeddedVector());
                clothes.updateEmbedding(embeddingJson);
                clothesRepository.save(clothes);
            } catch (JsonProcessingException e) {
                log.error("임베딩 JSON 변환 실패 - clothesId: {}", clothesId, e);
            }
        }

        // 2. 무신사 매칭 저장
        if (response.getMatchedMusinsaItems() != null) {
            for (ClosetAnalyzeResponseDto.MatchedMusinsaItem item : response.getMatchedMusinsaItems()) {
                // musinsaProductId로 MusinsaProduct 조회 (goods_no로 조회)
                Optional<MusinsaProduct> productOpt = musinsaProductRepository
                        .findByGoodsNo(item.getMusinsaProductId());

                if (productOpt.isPresent()) {
                    MusinsaProduct product = productOpt.get();
                    ClothesMusinsaMatchId matchId = new ClothesMusinsaMatchId(
                            clothesId,
                            product.getId());

                    ClothesMusinsaMatch match = ClothesMusinsaMatch.builder()
                            .id(matchId)
                            .clothes(clothes)
                            .product(productOpt.get())
                            .similarityScore(item.getSimilarityScore())
                            .rank(item.getRank().byteValue())
                            .build();

                    matchRepository.save(match);
                } else {
                    log.warn("무신사 상품을 찾을 수 없음 - musinsaProductId: {}", item.getMusinsaProductId());
                }
            }
        }
    }

    @Async("aiAnalysisExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onClothesUpdated(ClothesUpdatedEvent event) {
        log.info("AI 메타데이터 수정 요청 - clothesId: {}", event.getClothesId());
        try {
            aiClient.updateMarketMetadata(
                    event.getClothesId(),
                    com.ssafy.refit.domain.client.dto.MarketMetadataUpdateRequestDto.builder()
                            .price(event.getPrice())
                            .isPrivate(event.getIsPrivate())
                            .size(event.getSize())
                            .name(event.getName())
                            .category(event.getCategory())
                            .subCategory(event.getSubCategory())
                            .build());
            log.info("AI 메타데이터 수정 완료 - clothesId: {}", event.getClothesId());
        } catch (Exception e) {
            log.error("AI 메타데이터 수정 실패 - clothesId: {}", event.getClothesId(), e);
        }
    }
}
