package com.ssafy.refit.domain.auction.repository;

import com.ssafy.refit.domain.auction.entity.Bid;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BidsRepository extends JpaRepository<Bid, Long> {
}
