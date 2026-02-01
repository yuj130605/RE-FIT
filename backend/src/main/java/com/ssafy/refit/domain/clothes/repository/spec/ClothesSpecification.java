package com.ssafy.refit.domain.clothes.repository.spec;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.ClothesStyle;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import jakarta.persistence.criteria.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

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
            String sort) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // 공개된 옷만 (is_private = 0)
            predicates.add(cb.isFalse(root.get("isPrivate")));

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

            // 가격 필터: current_bid가 있으면 current_bid , 없으면 price 기준
            // SalesInfo 없는 옷 : 가격 범위가 있으면 제외, 가격 범위가 없으면 ASC/DESC 모두 맨 뒤에 위치
            if (minPrice != null || maxPrice != null) {
                Expression<Integer> effectivePrice = cb.coalesce(salesJoin.get("currentBid"), salesJoin.get("price"));

                predicates.add(cb.isNotNull(effectivePrice));

                if (minPrice != null) {
                    predicates.add(cb.greaterThanOrEqualTo(effectivePrice, minPrice));
                }
                if (maxPrice != null) {
                    predicates.add(cb.lessThanOrEqualTo(effectivePrice, maxPrice));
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

            // 정렬
            String s = (sort == null || sort.isBlank()) ? "LATEST" : sort;

            switch (s) {
                case "DEADLINE" -> {
                    predicates.add(cb.isTrue(salesJoin.get("isBidding")));
                    predicates.add(cb.isNotNull(salesJoin.get("auctionEndAt")));

                    LocalDateTime now = LocalDateTime.now();
                    predicates.add(cb.between(salesJoin.get("auctionEndAt"), now, now.plusHours(1)));

                    query.orderBy(
                            cb.asc(salesJoin.get("auctionEndAt")),
                            cb.desc(root.get("createdAt")));
                }

                case "POPULAR" -> {
                    // 인기 아이템: wishlist_count 내림차순 (SalesInfo 없어도 포함)
                    query.orderBy(
                            cb.desc(root.get("wishlistCount")),
                            cb.desc(root.get("createdAt")));
                }

                case "BID_PRICE_DESC" -> {
                    // 현재 입찰가 높은 순: 입찰가(currentBid)가 있고 + 경매 진행 중(isBidding=true)인 상품만 조회
                    predicates.add(cb.isNotNull(salesJoin.get("currentBid")));
                    predicates.add(cb.isTrue(salesJoin.get("isBidding")));

                    query.orderBy(
                            cb.desc(salesJoin.get("currentBid")),
                            cb.desc(root.get("createdAt")));
                }

                case "BID_PRICE_ASC" -> {
                    // 현재 입찰가 낮은 순: 입찰가(currentBid)가 있고 + 경매 진행 중(isBidding=true)인 상품만 조회
                    predicates.add(cb.isNotNull(salesJoin.get("currentBid")));
                    predicates.add(cb.isTrue(salesJoin.get("isBidding")));

                    query.orderBy(
                            cb.asc(salesJoin.get("currentBid")),
                            cb.desc(root.get("createdAt")));
                }

                case "SALE_PRICE_DESC" -> {
                    // 판매 희망가 높은 순: 판매가(price)가 있는 상품만 조회
                    predicates.add(cb.isNotNull(salesJoin.get("price")));

                    query.orderBy(
                            cb.desc(salesJoin.get("price")),
                            cb.desc(root.get("createdAt")));
                }

                case "SALE_PRICE_ASC" -> {
                    // 판매 희망가 낮은 순: 판매가(price)가 있는 상품만 조회
                    predicates.add(cb.isNotNull(salesJoin.get("price")));

                    query.orderBy(
                            cb.asc(salesJoin.get("price")),
                            cb.desc(root.get("createdAt")));
                }

                default -> {
                    // 최신순
                    query.orderBy(cb.desc(root.get("createdAt")));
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
            query.orderBy(cb.desc(root.get("createdAt")));
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}