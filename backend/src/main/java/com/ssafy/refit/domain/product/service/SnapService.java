package com.ssafy.refit.domain.product.service;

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

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SnapService {

        private final ClothesMusinsaMatchRepository clothesMusinsaMatchRepository;
        private final SnapItemsMapRepository snapItemsMapRepository;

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

                                        // 스냅 엔티티 + 상품 DTO 리스트 -> 스냅 DTO 변환
                                        return SnapDto.of(snap, productDtos);
                                })
                                .toList();

                return SnapListResponseDto.of(clothesId, snapDtos);
        }
}