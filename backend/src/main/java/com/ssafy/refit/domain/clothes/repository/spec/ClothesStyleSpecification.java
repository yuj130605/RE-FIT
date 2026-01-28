package com.ssafy.refit.domain.clothes.repository.spec;

import com.ssafy.refit.domain.clothes.entity.ClothesStyle;
import jakarta.persistence.criteria.JoinType;
import org.springframework.data.jpa.domain.Specification;

public class ClothesStyleSpecification {

    public static Specification<ClothesStyle> byClothesId(Integer clothesId) {
        return (root, query, cb) -> {
            if (query.getResultType() != Long.class && query.getResultType() != long.class) {
                root.fetch("style", JoinType.INNER);
            }
            return cb.equal(root.get("clothes").get("clothesId"), clothesId);
        };
    }
}