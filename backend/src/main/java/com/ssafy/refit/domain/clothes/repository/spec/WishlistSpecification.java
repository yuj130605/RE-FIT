package com.ssafy.refit.domain.clothes.repository.spec;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.Wishlist;
import com.ssafy.refit.domain.metadata.entity.Category;
import jakarta.persistence.criteria.*;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public class WishlistSpecification {

    public static Specification<Wishlist> filter(Integer userId, String type) {
        return (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            // 사용자 필터링
            predicates.add(criteriaBuilder.equal(root.get("user").get("userId"), userId));

            // 카테고리 필터링 (type이 존재할 경우)
            if (type != null && !type.isEmpty()) {
                Join<Wishlist, Clothes> clothesJoin = root.join("clothes", JoinType.INNER);
                Join<Clothes, Category> categoryJoin = clothesJoin.join("category", JoinType.INNER);
                Join<Category, Category> parentCategoryJoin = categoryJoin.join("parent", JoinType.LEFT);

                // majorCategory 구하기: parent가 있으면 parent의 이름, 없으면 본인의 이름
                Expression<String> majorCategory = criteriaBuilder.selectCase()
                        .when(parentCategoryJoin.isNotNull(), parentCategoryJoin.get("category"))
                        .otherwise(categoryJoin.get("category")).as(String.class);

                switch (type) {
                    case "HAT":
                        predicates.add(criteriaBuilder.equal(majorCategory, "소품"));
                        break;
                    case "TOP":
                        predicates.add(majorCategory.in("상의", "아우터"));
                        break;
                    case "BOTTOM":
                        predicates.add(majorCategory.in("바지", "원피스/스커트"));
                        break;
                    case "SHOES":
                        predicates.add(criteriaBuilder.equal(majorCategory, "신발"));
                        break;
                    default:
                        // 알 수 없는 타입이면 필터링하지 않음 (전체 조회)
                        break;
                }
            }

            // 최신순 정렬 (wishlistId 내림차순)
            query.orderBy(criteriaBuilder.desc(root.get("wishlistId")));

            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
    }
}
