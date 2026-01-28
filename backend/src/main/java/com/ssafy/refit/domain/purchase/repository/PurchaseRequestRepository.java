package com.ssafy.refit.domain.purchase.repository;

import com.ssafy.refit.domain.purchase.entity.PurchaseRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PurchaseRequestRepository extends JpaRepository<PurchaseRequest, Long> {
}
