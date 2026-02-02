package com.ssafy.refit.domain.purchase.repository;

import com.ssafy.refit.domain.purchase.entity.PurchaseRequest;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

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

    /**
     * 특정 의류에 대한 모든 구매 요청을 조회합니다.
     *
     * @param clothesId 의류 ID
     * @return 구매 요청 리스트
     */
    List<PurchaseRequest> findByClothes_ClothesId(Integer clothesId);

    /**
     * 특정 의류에 대한 모든 구매 요청을 페이지네이션하여 조회합니다.
     *
     * @param clothesId 의류 ID
     * @param pageable  페이징 정보
     * @return 구매 요청 페이지
     */
    Page<PurchaseRequest> findByClothes_ClothesId(Integer clothesId, Pageable pageable);

    /**
     * 특정 소유자의 의류에 대한 모든 구매 요청을 조회합니다.
     *
     * @param userId   소유자 ID
     * @param pageable 페이징 정보
     * @return 구매 요청 페이지
     */
    Page<PurchaseRequest> findByClothes_Owner_UserId(Integer userId, Pageable pageable);

    /**
     * 특정 사용자가 보낸 모든 구매 요청을 조회합니다.
     *
     * @param userId   제안자 ID
     * @param pageable 페이징 정보
     * @return 구매 요청 페이지
     */
    Page<PurchaseRequest> findByOfferer_UserId(Integer userId, Pageable pageable);
}
