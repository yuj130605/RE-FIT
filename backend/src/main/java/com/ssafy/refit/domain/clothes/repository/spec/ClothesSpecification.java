package com.ssafy.refit.domain.clothes.repository.spec;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.ClothesStyle;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import jakarta.persistence.criteria.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Slf4j
public class ClothesSpecification {

    public static Specification<Clothes> searchPublicClothes(
            String keyword,
            Integer majorCategory,
            Integer subCategory,
            List<Integer> styleIds,
            Integer minPrice,
            Integer maxPrice,
            boolean myClothes,
            Integer userId,
            String sort,
            String priceBasis,
            String priceOrder) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // 공개된 옷 OR 내 옷 (로그인 시)
            if (userId != null) {
                predicates.add(cb.or(
                        cb.isFalse(root.get("isPrivate")),
                        cb.equal(root.get("owner").get("userId"), userId)));
            } else {
                predicates.add(cb.isFalse(root.get("isPrivate")));
            }

            // SalesInfo LEFT JOIN (판매글이 없는 옷도 있을 수 있으므로)
            Join<Clothes, SalesInfo> salesJoin = root.join("salesInfos", JoinType.LEFT);

            // keyword 검색
            // clothes.productName OR sales_infos.description 에 keyword가 있는지 확인
            if (StringUtils.hasText(keyword)) {
                String pattern = "%" + keyword + "%";

                predicates.add(cb.or(
                        cb.like(root.get("productName"), pattern),
                        cb.like(salesJoin.get("description"), pattern)));
            }

            // 카테고리 필터
            // 소분류가 선택되었으면 소분류 기준, 소분류가 선택되지 않았으면 대분류 기준
            if (subCategory != null) {
                predicates.add(cb.equal(
                        root.get("category").get("categoryId"),
                        subCategory.shortValue()));
            } else if (majorCategory != null) {
                predicates.add(cb.equal(
                        root.get("category").get("parent").get("categoryId"),
                        majorCategory.shortValue()));
            }

            // 스타일 필터
            if (styleIds != null && !styleIds.isEmpty()) {
                // 중복 입력 방지
                List<Short> uniqueStyleIds = styleIds.stream()
                        .filter(s -> s != null)
                        .map(Integer::shortValue)
                        .distinct()
                        .toList();

                for (Short sid : uniqueStyleIds) {
                    Subquery<Integer> sq = query.subquery(Integer.class);
                    Root<ClothesStyle> cs = sq.from(ClothesStyle.class);

                    sq.select(cb.literal(1));
                    sq.where(
                            cb.equal(cs.get("clothes").get("clothesId"), root.get("clothesId")),
                            cb.equal(cs.get("style").get("styleId"), sid));

                    predicates.add(cb.exists(sq));
                }
            }

            // 내 옷만 보기 (isPrivate = 0)
            if (myClothes) {
                if (userId == null) {
                    // 호출부에서 userId는 무조건 넘어오게 하는 게 베스트지만,
                    // 방어적으로 "없으면 결과 0건" 처리
                    predicates.add(cb.disjunction());
                } else {
                    predicates.add(cb.equal(root.get("owner").get("userId"), userId));
                }
            }

            // --- 가격 기준/정렬 UX 로직 시작 ---

            // 가격 모드 활성화 여부 및 유효 기준(Basis)/순서(Order) 결정
            // priceBasis, priceOrder, minPrice, maxPrice 중 하나라도 존재하면 "가격 모드"로 동작
            boolean isPriceMode = (StringUtils.hasText(priceBasis) || StringUtils.hasText(priceOrder)
                    || minPrice != null || maxPrice != null);

            // Defaulting Rule:
            // - Basis 미지정 -> "PRICE"
            // - Order 미지정 -> "ASC"
            String effectiveBasis = (StringUtils.hasText(priceBasis) && "BID".equalsIgnoreCase(priceBasis)) ? "BID"
                    : "PRICE";
            String effectiveOrder = (StringUtils.hasText(priceOrder) && "DESC".equalsIgnoreCase(priceOrder)) ? "DESC"
                    : "ASC";

            // 가격 필터 적용 (Price Mode 일 때만)
            // min, max가 없더라도 "Basis에 해당하는 값이 IS NOT NULL"이어야 함이 전제
            log.debug("isPriceMode: {}", isPriceMode);
            if (isPriceMode) {
                if ("BID".equals(effectiveBasis)) {
                    // BID 기준: currentBid 존재 + 경매 진행중(isBidding=true)
                    Expression<Integer> currentBid = salesJoin.get("currentBid");
                    predicates.add(cb.isNotNull(currentBid));
                    predicates.add(cb.isTrue(salesJoin.get("isBidding")));

                    if (minPrice != null) {
                        predicates.add(cb.greaterThanOrEqualTo(currentBid, minPrice));
                    }
                    if (maxPrice != null) {
                        predicates.add(cb.lessThanOrEqualTo(currentBid, maxPrice));
                    }
                } else {
                    // PRICE 기준 (기본): price 존재
                    Expression<Integer> price = salesJoin.get("price");
                    predicates.add(cb.isNotNull(price));

                    if (minPrice != null) {
                        predicates.add(cb.greaterThanOrEqualTo(price, minPrice));
                    }
                    if (maxPrice != null) {
                        predicates.add(cb.lessThanOrEqualTo(price, maxPrice));
                    }
                }
            }

            // 정렬 적용
            String s = (sort == null || sort.isBlank()) ? "LATEST" : sort;
            log.debug("정렬기준: {}", s);

            switch (s) {
                case "DEADLINE" -> {
                    // 마감임박순
                    // (단, DEADLINE은 경매 관련이므로 isBidding 체크는 필수)
                    predicates.add(cb.isTrue(salesJoin.get("isBidding")));
                    predicates.add(cb.isNotNull(salesJoin.get("auctionEndAt")));

                    LocalDateTime now = LocalDateTime.now();
                    predicates.add(cb.between(salesJoin.get("auctionEndAt"), now, now.plusHours(1)));

                    query.orderBy(
                            cb.asc(salesJoin.get("auctionEndAt")),
                            cb.desc(root.get("clothesId")));
                }

                case "POPULAR" -> {
                    // 인기 아이템: wishlist_count 내림차순
                    query.orderBy(
                            cb.desc(root.get("wishlistCount")),
                            cb.desc(root.get("clothesId")));
                }

                default -> {
                    // LATEST (기본값) 이거나 그 외
                    if (isPriceMode) {
                        // 가격 모드 활성화 시 -> 가격 정렬 우선
                        Expression<Integer> sortExpression = "BID".equals(effectiveBasis)
                                ? salesJoin.get("currentBid")
                                : salesJoin.get("price");

                        log.info("[정렬 적용] PRICE MODE 활성화");
                        log.info("[정렬 기준] basis={}, order={}", effectiveBasis, effectiveOrder);
                        log.info("[보조 정렬] clothesId DESC 적용됨");

                        if ("DESC".equals(effectiveOrder)) {
                            query.orderBy(
                                    cb.desc(sortExpression),
                                    cb.desc(root.get("clothesId")));
                        } else {
                            query.orderBy(
                                    cb.asc(sortExpression),
                                    cb.desc(root.get("clothesId")));
                        }
                    } else {
                        // 가격 모드 비활성 -> 최신순
                        log.info("[정렬 적용] LATEST MODE");
                        log.info("[정렬 기준] clothesId DESC (최신순)");
                        query.orderBy(cb.desc(root.get("clothesId")));
                    }
                }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    public static Specification<Clothes> findMyClothes(Integer userId, List<Integer> categoryIds) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            query.distinct(true);

            // 내 옷 (owner = userId)
            predicates.add(cb.equal(root.get("owner").get("userId"), userId));

            // 카테고리 필터 (대분류 기준)
            if (categoryIds != null && !categoryIds.isEmpty()) {
                // category.parent.categoryId IN (ids) OR category.categoryId IN (ids)
                predicates.add(cb.or(
                        root.get("category").get("parent").get("categoryId").in(categoryIds),
                        root.get("category").get("categoryId").in(categoryIds)));
            }

            // 정렬
            query.orderBy(cb.desc(root.get("clothesId")));
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}