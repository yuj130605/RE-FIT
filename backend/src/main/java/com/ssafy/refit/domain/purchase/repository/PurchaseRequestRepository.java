package com.ssafy.refit.domain.purchase.repository;

import com.ssafy.refit.domain.purchase.entity.PurchaseRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PurchaseRequestRepository extends JpaRepository<PurchaseRequest, Long> {

    /**
     * 특정 옷과 제안자로 구매 요청을 조회합니다.
     *
     * @param clothesId 옷 ID
     * @param userId    제안자(사용자) ID
     * @return Optional<PurchaseRequest>
     */
    java.util.Optional<PurchaseRequest> findByClothes_ClothesIdAndOfferer_UserId(Integer clothesId, Integer userId);
}
