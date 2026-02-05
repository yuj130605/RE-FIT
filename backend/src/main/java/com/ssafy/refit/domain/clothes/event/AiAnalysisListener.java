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
    private final org.springframework.beans.factory.ObjectProvider<AiAnalysisListener> selfProvider;

    private final org.springframework.data.redis.core.RedisTemplate<String, Object> redisTemplateForObject;
    private static final String QUEUE_NAME = "queue:clothes-analysis";

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @SuppressWarnings("null")
    public void onClothesCreated(ClothesCreatedEvent event) {
        Integer clothesId = event.getClothesId();
        log.info("옷 등록 이벤트 수신 - clothesId: {}", clothesId);

        // Redis Queue에 등록 (Producer)
        try {
            redisTemplateForObject.opsForList().rightPush(QUEUE_NAME, clothesId.toString());
            log.info("옷 분석 작업 큐 등록 완료 - clothesId: {}", clothesId);

            // 초기 상태는 이미 PENDING 일 것이므로, 필요하면 여기서 업데이트하거나 유지

        } catch (Exception e) {
            log.error("옷 분석 작업 큐 등록 실패 - clothesId: {}", clothesId, e);
            // 큐 등록 실패 시 DB 상태를 FAILED로 변경하는 것이 안전함
            updateAnalysisStatus(clothesId, AnalysisStatus.FAILED);
        }
    }

    /**
     * 워커에 의해 호출되는 실제 분석 로직
     */
    /**
     * 워커에 의해 호출되는 실제 분석 로직
     * 트랜잭션 분리: 작업 시작(DB) -> AI 호출(No Tx) -> 결과 저장(DB)
     */
    public void processAnalysisFromQueue(Integer clothesId) {
        log.info("AI 분석 시작 (Worker) - clothesId: {}", clothesId);

        try {
            // 1. 상태 변경 및 데이터 조회 (별도 트랜잭션)
            AiAnalysisListener self = selfProvider.getObject();
            AnalysisRequest request = self.startAnalysis(clothesId);

            // 2. AI 서버 호출 (재시도 포함, 트랜잭션 없음)
            log.info("AI 서버 호출 시작 - clothesId: {}", clothesId);
            ClosetAnalyzeResponseDto response = aiClient.analyzeCloset(
                    clothesId,
                    request.imageUrl(),
                    request.majorCategory(),
                    request.subCategory(),
                    request.isPrivate());
            log.info("AI 서버 호출 완료 - clothesId: {}", clothesId);

            // 3. 결과 저장 (별도 트랜잭션)
            self.completeAnalysis(clothesId, response);

        } catch (Exception e) {
            log.error("AI 분석 실패 - clothesId: {}", clothesId, e);
            try {
                selfProvider.getObject().failAnalysis(clothesId);
            } catch (Exception ex) {
                log.error("실패 상태 업데이트 중 오류 발생", ex);
            }
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public AnalysisRequest startAnalysis(Integer clothesId) {
        Clothes clothes = clothesRepository.findById(clothesId)
                .orElseThrow(() -> new RuntimeException("옷을 찾을 수 없습니다: " + clothesId));

        // processing 상태 변경
        updateAnalysisStatus(clothesId, AnalysisStatus.PROCESSING);

        // AI 호출에 필요한 데이터 추출 (트랜잭션 내에서 프록시 초기화)
        String majorCategory = clothes.getCategory().getParent() != null
                ? clothes.getCategory().getParent().getCategory()
                : clothes.getCategory().getCategory();

        return new AnalysisRequest(
                clothes.getImageUrl(),
                majorCategory,
                clothes.getCategory().getCategory(),
                clothes.getIsPrivate());
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void completeAnalysis(Integer clothesId, ClosetAnalyzeResponseDto response) {
        // 결과 저장 로직 (기존 saveAnalysisResult 활용)
        saveAnalysisResult(clothesId, response);

        // 4. ChromaDB 저장 결과 확인
        if (Boolean.FALSE.equals(response.getChromadbSaved())) {
            log.warn("ChromaDB 저장 실패 (AI 서버에서 3회 재시도 후 실패) - clothesId: {}", clothesId);
        }

        // 5. 상태를 COMPLETED로 변경
        updateAnalysisStatus(clothesId, AnalysisStatus.COMPLETED);
        log.info("AI 분석 완료 및 상태 업데이트 - clothesId: {}", clothesId);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void failAnalysis(Integer clothesId) {
        updateAnalysisStatus(clothesId, AnalysisStatus.FAILED);
    }

    private record AnalysisRequest(
            String imageUrl,
            String majorCategory,
            String subCategory,
            Boolean isPrivate) {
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

        // [DEBUG] AI 응답 정보 로깅
        log.info("============================================================");
        log.info("[DEBUG] saveAnalysisResult 시작 - clothesId: {}", clothesId);
        log.info("[DEBUG] embeddedVector 존재: {}",
                response.getEmbeddedVector() != null && !response.getEmbeddedVector().isEmpty());
        log.info("[DEBUG] matchedMusinsaItems 존재: {}", response.getMatchedMusinsaItems() != null);
        if (response.getMatchedMusinsaItems() != null) {
            log.info("[DEBUG] matchedMusinsaItems 개수: {}", response.getMatchedMusinsaItems().size());
        }
        log.info("============================================================");

        // 1. 임베딩 저장
        if (response.getEmbeddedVector() != null && !response.getEmbeddedVector().isEmpty()) {
            try {
                String embeddingJson = objectMapper.writeValueAsString(response.getEmbeddedVector());
                clothes.updateEmbedding(embeddingJson);
                clothesRepository.save(clothes);
                log.info("[DEBUG] 임베딩 저장 완료 - clothesId: {}", clothesId);
            } catch (JsonProcessingException e) {
                log.error("임베딩 JSON 변환 실패 - clothesId: {}", clothesId, e);
            }
        }

        // 2. 무신사 매칭 저장
        if (response.getMatchedMusinsaItems() != null) {
            log.info("[DEBUG] 무신사 매칭 저장 시작 - 총 {}개 아이템", response.getMatchedMusinsaItems().size());

            for (ClosetAnalyzeResponseDto.MatchedMusinsaItem item : response.getMatchedMusinsaItems()) {
                log.info("[DEBUG] 매칭 아이템 처리 - musinsaProductId(goods_no): {}, similarityScore: {}, rank: {}",
                        item.getMusinsaProductId(), item.getSimilarityScore(), item.getRank());

                // musinsaProductId로 MusinsaProduct 조회 (goods_no로 조회)
                Optional<MusinsaProduct> productOpt = musinsaProductRepository
                        .findByGoodsNo(item.getMusinsaProductId());

                log.info("[DEBUG] DB 조회 결과 - goods_no: {}, isPresent: {}",
                        item.getMusinsaProductId(), productOpt.isPresent());

                if (productOpt.isPresent()) {
                    MusinsaProduct product = productOpt.get();
                    log.info("[DEBUG] 매칭 성공 - product.id: {}, product.goods_no: {}",
                            product.getId(), product.getGoodsNo());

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
                    log.info("[DEBUG] 매칭 저장 완료 - clothesId: {}, musinsaProductId: {}",
                            clothesId, product.getId());
                } else {
                    log.warn(
                            "[DEBUG] 무신사 상품을 찾을 수 없음 - musinsaProductId(goods_no): {} (이 번호가 musinsa_products 테이블에 없음!)",
                            item.getMusinsaProductId());
                }
            }
        }
        log.info("============================================================");
        log.info("[DEBUG] saveAnalysisResult 종료 - clothesId: {}", clothesId);
        log.info("============================================================");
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
