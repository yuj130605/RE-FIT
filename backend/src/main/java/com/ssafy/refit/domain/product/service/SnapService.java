package com.ssafy.refit.domain.product.service;

import com.ssafy.refit.domain.product.dto.OutfitDiscoverResponseDto;
import com.ssafy.refit.domain.product.dto.OutfitDiscoverResponseDto.MatchedItemDto;
import com.ssafy.refit.domain.product.dto.OutfitDiscoverResponseDto.OutfitDto;
import com.ssafy.refit.domain.product.dto.SnapListResponseDto;
import com.ssafy.refit.domain.product.dto.SnapListResponseDto.MusinsaProductDto;
import com.ssafy.refit.domain.product.dto.SnapListResponseDto.SnapDto;
import com.ssafy.refit.domain.product.entity.ClothesMusinsaMatch;
import com.ssafy.refit.domain.product.entity.MusinsaProduct;
import com.ssafy.refit.domain.product.entity.MusinsaSnap;
import com.ssafy.refit.domain.product.entity.SnapItemsMap;
import com.ssafy.refit.domain.product.repository.ClothesMusinsaMatchRepository;
import com.ssafy.refit.domain.product.repository.SnapItemsMapRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SnapService {

        private final ClothesMusinsaMatchRepository clothesMusinsaMatchRepository;
        private final SnapItemsMapRepository snapItemsMapRepository;
        private final com.ssafy.refit.domain.clothes.repository.SalesInfoRepository salesInfoRepository;

        // 상의 카테고리 (parent_id)
        private static final Set<Integer> TOP_CATEGORIES = Set.of(3, 6); // 상의, 아우터
        // 하의 카테고리 (parent_id)
        private static final Set<Integer> BOTTOM_CATEGORIES = Set.of(2, 7); // 바지, 원피스/스커트

        public SnapListResponseDto getSnapsByClothesId(Integer clothesId) {
                log.info("[SnapService] getSnapsByClothesId 호출 - clothesId: {}", clothesId);

                // 1. 해당 옷과 매칭된 무신사 상품을 조회
                List<ClothesMusinsaMatch> matches = clothesMusinsaMatchRepository.findByClothesId(clothesId);
                log.info("[SnapService] Step 1 - matches 조회 결과: {} 건", matches.size());

                // 매칭된 상품이 없으면 빈 리스트 반환
                if (matches.isEmpty()) {
                        return SnapListResponseDto.of(clothesId, Collections.emptyList());
                }

                // 매칭된 상품들의 ID 목록 추출
                List<Integer> productIds = matches.stream()
                                .map(m -> m.getProduct().getId())
                                .toList();
                log.info("[SnapService] Step 2 - productIds: {}", productIds);

                // 2. 매칭된 상품이 포함된 스냅 ID들을 조회
                List<SnapItemsMap> matchMaps = snapItemsMapRepository.findByProduct_IdIn(productIds);
                log.info("[SnapService] Step 3 - matchMaps 조회 결과: {} 건", matchMaps.size());

                List<Long> snapIds = matchMaps.stream()
                                .map(m -> m.getSnap().getSnapId())
                                .distinct()
                                .toList();
                log.info("[SnapService] Step 4 - snapIds: {}", snapIds);

                if (snapIds.isEmpty()) {
                        log.warn("[SnapService] snapIds가 비어있어 빈 리스트 반환");
                        return SnapListResponseDto.of(clothesId, Collections.emptyList());
                }

                // 3. 조회된 스냅 ID들에 포함된 모든 상품 정보를 한 번에 조회 (성능 최적화)
                List<SnapItemsMap> allMaps = snapItemsMapRepository.findBySnapIds(snapIds);
                log.info("[SnapService] Step 5 - allMaps 조회 결과: {} 건", allMaps.size());

                // 4. 스냅별로 상품 리스트 그룹화 (Key: 스냅, Value: 상품리스트)
                Map<MusinsaSnap, List<MusinsaProduct>> snapMap = allMaps.stream()
                                .collect(Collectors.groupingBy(
                                                SnapItemsMap::getSnap,
                                                Collectors.mapping(SnapItemsMap::getProduct, Collectors.toList())));

                // 5. DTO로 변환
                List<SnapDto> snapDtos = snapMap.entrySet().stream()
                                .map(entry -> {
                                        MusinsaSnap snap = entry.getKey();
                                        List<MusinsaProduct> products = entry.getValue();

                                        // 상품 엔티티 -> 상품 DTO 변환
                                        List<MusinsaProductDto> productDtos = products
                                                        .stream().map(MusinsaProductDto::from)
                                                        .toList();

                                        // image_urls[0] 추출 (썸네일)
                                        String thumbnailUrl = extractThumbnailUrl(snap.getImageUrls());

                                        // 스냅 엔티티 + 상품 DTO 리스트 + 썸네일 -> 스냅 DTO 변환
                                        return SnapDto.of(snap, productDtos, thumbnailUrl);
                                })
                                .toList();

                return SnapListResponseDto.of(clothesId, snapDtos);
        }

        /**
         * 공개 유저 상품으로 완성 가능한 스냅 코디 발견
         * - 상의 + 하의 모두 매칭 가능한 스냅만 반환
         */
        public OutfitDiscoverResponseDto discoverOutfits(int limit) {
                log.info("[SnapService] discoverOutfits 호출 - limit: {}", limit);

                // 1. 공개 상품의 모든 무신사 매칭 조회
                List<ClothesMusinsaMatch> allMatches = clothesMusinsaMatchRepository.findAllPublicMatches();
                log.info("[SnapService] Step 1 - 공개 매칭 조회: {} 건", allMatches.size());

                if (allMatches.isEmpty()) {
                        log.warn("[SnapService] 공개 매칭이 없음");
                        return OutfitDiscoverResponseDto.of(Collections.emptyList());
                }

                // 2. 무신사 상품 ID → 유저 상품 HashMap (중복 시 rank 낮은 것 우선)
                Map<Integer, ClothesMusinsaMatch> musinsaToClothes = allMatches.stream()
                                .collect(Collectors.toMap(
                                                m -> m.getProduct().getId(),
                                                m -> m,
                                                (existing, replacement) -> existing.getRank() < replacement.getRank()
                                                                ? existing
                                                                : replacement));
                log.info("[SnapService] Step 2 - 매핑 생성: {} 개 무신사 상품", musinsaToClothes.size());

                // 3. 매핑된 무신사 상품이 포함된 스냅 조회
                List<SnapItemsMap> snapMaps = snapItemsMapRepository.findByProduct_IdIn(
                                new ArrayList<>(musinsaToClothes.keySet()));
                log.info("[SnapService] Step 3 - 스냅 아이템 조회: {} 건", snapMaps.size());

                // 4. 스냅별로 그룹화
                Map<MusinsaSnap, List<SnapItemsMap>> snapGrouped = snapMaps.stream()
                                .collect(Collectors.groupingBy(SnapItemsMap::getSnap));

                // 4-1. 옷 ID 목록 추출
                List<Integer> clothesIds = new ArrayList<>(musinsaToClothes.values()).stream()
                                .map(m -> m.getClothes().getClothesId())
                                .toList();

                // 4-2. 판매 정보 일괄 조회 및 가격 맵 생성 (SalesInfo가 있으면 가격, 없으면 null)
                Map<Integer, Integer> clothesPriceMap = salesInfoRepository.findByClothes_ClothesIdIn(clothesIds)
                                .stream()
                                .filter(info -> info.getPrice() != null)
                                .collect(Collectors.toMap(
                                                info -> info.getClothes().getClothesId(),
                                                info -> info.getPrice(), // 판매 희망 가격
                                                (existing, replacement) -> existing // 중복 시 기존 값 유지
                                ));

                // 5. 상의 + 하의 필터링 후 DTO 변환
                List<OutfitDto> outfits = snapGrouped.entrySet().stream()
                                .map(entry -> buildOutfitDto(entry.getKey(), entry.getValue(), musinsaToClothes,
                                                clothesPriceMap))
                                .filter(this::hasTopAndBottom)
                                .sorted((a, b) -> Float.compare(b.getTotalSimilarityScore(),
                                                a.getTotalSimilarityScore()))
                                .limit(limit)
                                .toList();

                log.info("[SnapService] Step 5 - 최종 코디: {} 건", outfits.size());
                return OutfitDiscoverResponseDto.of(outfits);
        }

        private OutfitDto buildOutfitDto(MusinsaSnap snap, List<SnapItemsMap> itemMaps,
                        Map<Integer, ClothesMusinsaMatch> musinsaToClothes,
                        Map<Integer, Integer> clothesPriceMap) {
                // 1. 매칭되는 아이템을 모두 DTO로 변환
                List<MatchedItemDto> allMatchedItems = itemMaps.stream()
                                .map(SnapItemsMap::getProduct)
                                .filter(p -> musinsaToClothes.containsKey(p.getId()))
                                .map(p -> {
                                        ClothesMusinsaMatch match = musinsaToClothes.get(p.getId());
                                        Integer price = clothesPriceMap.get(match.getClothes().getClothesId());
                                        return MatchedItemDto.of(p, match, price);
                                })
                                .toList();

                // 2. clothesId 별로 중복 제거 (유사도가 가장 높은 것만 유지)
                Map<Integer, MatchedItemDto> bestMatches = allMatchedItems.stream()
                                .collect(Collectors.toMap(
                                                item -> item.getMatchedClothes().getClothesId(), // Key: clothesId
                                                item -> item, // Value: DTO
                                                (existing, replacement) -> existing.getMatchedClothes()
                                                                .getSimilarityScore() < replacement
                                                                                .getMatchedClothes()
                                                                                .getSimilarityScore()
                                                                                                ? replacement
                                                                                                : existing // 더 높은 점수 유지
                                ));

                // 3. 필터링된 리스트 반환 (Map values -> List)
                List<MatchedItemDto> deduplicatedItems = new ArrayList<>(bestMatches.values());

                return OutfitDto.of(snap, deduplicatedItems, itemMaps.size());
        }

        private boolean hasTopAndBottom(OutfitDto outfit) {
                boolean hasTop = outfit.getItems().stream()
                                .anyMatch(i -> i.getParentCategoryId() != null
                                                && TOP_CATEGORIES.contains(i.getParentCategoryId()));
                boolean hasBottom = outfit.getItems().stream()
                                .anyMatch(i -> i.getParentCategoryId() != null
                                                && BOTTOM_CATEGORIES.contains(i.getParentCategoryId()));
                return hasTop && hasBottom;
        }

        /**
         * image_urls JSON에서 첫 번째 URL 추출
         * 
         * @param imageUrlsJson JSON 배열 문자열 (예: ["url1", "url2"])
         * @return 첫 번째 URL, 없으면 null
         */
        private String extractThumbnailUrl(String imageUrlsJson) {
                if (imageUrlsJson == null || imageUrlsJson.trim().isEmpty()) {
                        return null;
                }

                try {
                        // JSON 배열 파싱: ["url1", "url2"] -> url1
                        String trimmed = imageUrlsJson.trim();
                        if (trimmed.startsWith("[") && trimmed.contains("\"")) {
                                int firstQuote = trimmed.indexOf("\"");
                                int secondQuote = trimmed.indexOf("\"", firstQuote + 1);
                                if (firstQuote != -1 && secondQuote != -1) {
                                        return trimmed.substring(firstQuote + 1, secondQuote);
                                }
                        }
                        return null;
                } catch (Exception e) {
                        log.warn("[SnapService] image_urls 파싱 실패: {}", imageUrlsJson, e);
                        return null;
                }
        }
}