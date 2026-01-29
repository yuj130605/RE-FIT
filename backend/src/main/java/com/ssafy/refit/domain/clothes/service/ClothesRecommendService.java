package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.clothes.dto.AiInteractionDto;
import com.ssafy.refit.domain.clothes.dto.AiInteractionDto.AiRequest;
import com.ssafy.refit.domain.clothes.dto.AiInteractionDto.AiResponse;
import com.ssafy.refit.domain.clothes.dto.AiInteractionDto.MusinsaItem;
import com.ssafy.refit.domain.clothes.dto.AiInteractionDto.Recommendation;
import com.ssafy.refit.domain.clothes.dto.AiInteractionDto.SnapRequestItem;
import com.ssafy.refit.domain.clothes.dto.AiInteractionDto.ReplaceItem;
import com.ssafy.refit.domain.clothes.dto.UsedSnapResponseDto;
import com.ssafy.refit.domain.clothes.dto.UsedSnapResponseDto.RecommendedClothesDto;
import com.ssafy.refit.domain.clothes.dto.UsedSnapResponseDto.RecommendedItemDto;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import com.ssafy.refit.domain.product.entity.MusinsaProduct;
import com.ssafy.refit.domain.product.entity.SnapItemsMap;
import com.ssafy.refit.domain.product.repository.SnapItemsMapRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 스냅 기반 중고 의류 추천 서비스
 * AI 서버와 통신하여 유사한 중고 의류를 추천받고, 상세 정보를 조합하여 반환합니다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClothesRecommendService {

    private final SnapItemsMapRepository snapItemsMapRepository;
    private final ClothesRepository clothesRepository;
    private final SalesInfoRepository salesInfoRepository;

    @Value("${ai.server.url}")
    private String aiServerUrl;

    @Value("${ai.server.port}")
    private int aiServerPort;

    private static final String SIMILAR_ITEMS_PATH = "/api/v1/market/similar";

    /**
     * 특정 스냅 ID에 대해 AI 추천 중고 의류 목록을 조회합니다.
     *
     * @param snapId 스냅 ID
     * @return 추천된 중고 의류 목록 DTO
     */
    public UsedSnapResponseDto getRecommendedUsedItems(Long snapId) {

        // 1. 스냅에 포함된 무신사 상품 정보 조회
        // (SnapItemsMapRepository는 product 도메인이지만, 데이터 참조를 위해 주입받아 사용)
        List<SnapItemsMap> snapItems = snapItemsMapRepository.findBySnapIds(List.of(snapId));

        if (snapItems.isEmpty()) {
            throw new ResourceNotFoundException("해당 스냅을 찾을 수 없습니다. Snap ID: " + snapId);
        }

        // 2. AI 서버로 보낼 요청(Request) 데이터 생성
        int limitPerItem = 3; // 각 아이템 당 추천받을 개수
        AiRequest aiRequest = createAiRequest(snapId, snapItems, limitPerItem);

        // 3. AI 서버 통신 (POST)
        RestTemplate restTemplate = new RestTemplate();
        AiResponse aiResponse;
        try {
            String fullUrl = aiServerUrl + ":" + aiServerPort + SIMILAR_ITEMS_PATH;
            aiResponse = restTemplate.postForObject(fullUrl, aiRequest, AiResponse.class);
        } catch (Exception e) {
            log.error("AI Server Connection Failed: {}", e.getMessage());
            // 에러 발생 시 빈 결과 반환 (또는 예외를 던져서 컨트롤러에서 처리)
            return UsedSnapResponseDto.of(snapId, Collections.emptyList());
        }

        if (aiResponse == null || aiResponse.getRecommendations() == null
                || aiResponse.getRecommendations().isEmpty()) {
            return UsedSnapResponseDto.of(snapId, Collections.emptyList());
        }

        // 4. 응답 데이터 처리 및 최종 DTO 변환
        return processAiResponse(snapId, aiResponse);
    }

    /**
     * AI 요청 객체 생성 (private helper)
     */
    private AiRequest createAiRequest(Long snapId, List<SnapItemsMap> snapItems, int limit) {
        List<MusinsaItem> musinsaItems = snapItems.stream()
                .map(item -> {
                    MusinsaProduct product = item.getProduct();
                    // 카테고리 정보 추출 (Null Safe)
                    String major = "기타";
                    String sub = "기타";

                    if (product.getCategory() != null) {
                        sub = product.getCategory().getCategory();
                        if (product.getCategory().getParent() != null) {
                            major = product.getCategory().getParent().getCategory();
                        }
                    }

                    return MusinsaItem.builder()
                            .musinsaProductId(product.getGoodsNo()) // goodsNo 사용 (AI 서버에서 임베딩 조회용)
                            .majorCategory(major)
                            .subCategory(sub)
                            .build();
                })
                .toList();

        SnapRequestItem snapRequest = SnapRequestItem.builder()
                .snapId(snapId)
                .musinsaItems(musinsaItems)
                .build();

        return AiRequest.of(List.of(snapRequest), limit);
    }

    /**
     * AI 응답을 가공하여 최종 결과 반환 (private helper)
     */
    private UsedSnapResponseDto processAiResponse(Long snapId, AiResponse aiResponse) {
        // 1개의 스냅에 대한 요청이었으므로 첫 번째 결과만 사용
        Recommendation recommendation = aiResponse.getRecommendations().get(0);

        // 4-1. 추천된 모든 clothesId 수집 (중복 제거)
        List<Integer> allClothesIds = new ArrayList<>();
        if (recommendation.getRecommendedItems() != null) {
            recommendation.getRecommendedItems().forEach(item -> {
                if (item.getReplaceItems() != null) {
                    item.getReplaceItems().forEach(replace -> allClothesIds.add(replace.getClothesId()));
                }
            });
        }

        if (allClothesIds.isEmpty()) {
            return UsedSnapResponseDto.of(snapId, Collections.emptyList());
        }

        // 4-2. DB에서 옷 정보와 판매 정보 일괄 조회 (Batch Fetch)
        Map<Integer, Clothes> clothesMap = clothesRepository.findAllById(allClothesIds).stream()
                .collect(Collectors.toMap(Clothes::getClothesId, Function.identity()));

        Map<Integer, SalesInfo> salesInfoMap = salesInfoRepository.findByClothes_ClothesIdIn(allClothesIds).stream()
                .collect(Collectors.toMap(info -> info.getClothes().getClothesId(), Function.identity()));

        // 4-3. AI 응답 구조를 유지하면서 상세 정보 매핑
        List<RecommendedItemDto> recommendedItemDtos = recommendation.getRecommendedItems().stream()
                .map(recItem -> {
                    List<RecommendedClothesDto> replaceItems = (recItem.getReplaceItems() != null
                            ? recItem.getReplaceItems()
                            : Collections.<ReplaceItem>emptyList()).stream()
                            .filter(replace -> clothesMap.containsKey(replace.getClothesId())) // DB에 없는 옷(삭제됨 등) 제외
                            .map(replace -> {
                                Clothes clothes = clothesMap.get(replace.getClothesId());
                                SalesInfo salesInfo = salesInfoMap.get(replace.getClothesId());

                                // DTO 변환 (유사도 점수 포함)
                                return RecommendedClothesDto.from(clothes, salesInfo, replace.getSimilarityScore());
                            })
                            .toList();

                    return RecommendedItemDto.builder()
                            .musinsaProductId(recItem.getMusinsaProductId())
                            .replaceItems(replaceItems)
                            .build();
                })
                .toList();

        return UsedSnapResponseDto.of(snapId, recommendedItemDtos);
    }
}
