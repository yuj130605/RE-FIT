package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.common.exception.DuplicateResourceException;
import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.clothes.dto.WishlistItemResponse;
import com.ssafy.refit.domain.clothes.dto.WishlistResponse;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.Wishlist;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.clothes.repository.WishlistRepository;
import com.ssafy.refit.domain.clothes.repository.spec.WishlistSpecification;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Slf4j
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class WishlistService {

        private final WishlistRepository wishlistRepository;
        private final ClothesRepository clothesRepository;
        private final UserRepository userRepository;

        /**
         * 관심 매물 목록 조회
         */
        public PageResponse<WishlistItemResponse> getWishlist(
                        Integer userId, String type, Pageable pageable) {

                Specification<Wishlist> spec = WishlistSpecification
                                .filter(userId, type);

                Page<Wishlist> wishlistPage = wishlistRepository.findAll(spec,
                                pageable);

                Page<WishlistItemResponse> itemPage = wishlistPage
                                .map(this::toWishlistItem);

                return PageResponse.of(itemPage);
        }

        private WishlistItemResponse toWishlistItem(Wishlist wishlist) {
                Clothes clothes = wishlist.getClothes();

                return WishlistItemResponse.builder()
                                .wishlistId(wishlist.getWishlistId())
                                .clothesId(clothes.getClothesId())
                                .imageUrl(clothes.getImageUrl())
                                .build();
        }

        /**
         * 관심 매물 등록
         *
         * @param userId    사용자 ID
         * @param clothesId 옷 ID
         * @return 등록 결과 응답
         */
        @Transactional
        public WishlistResponse addWishlist(Integer userId, Integer clothesId) {
                // 사용자 조회
                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

                // 옷 조회
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("옷을 찾을 수 없습니다."));

                // 비공개 옷인지 확인
                if (clothes.getIsPrivate()) {
                        throw new ForbiddenException("비공개 옷은 관심 매물로 등록할 수 없습니다.");
                }

                // 본인 옷은 관심 매물로 등록 불가
                if (clothes.getOwner().equals(user)) {
                        // 본인 옷 등록 방지 (Bad Request 또는 Forbidden)
                        throw new IllegalArgumentException("본인의 옷은 관심 매물로 등록할 수 없습니다.");
                }

                // 이미 등록된 관심 매물인지 확인
                if (wishlistRepository.existsByUserAndClothes(user, clothes)) {
                        throw new DuplicateResourceException("이미 관심 매물로 등록된 옷입니다.");
                }

                // 관심 매물 등록
                Wishlist wishlist = Wishlist.builder()
                                .user(user)
                                .clothes(clothes)
                                .build();

                Wishlist savedWishlist = wishlistRepository.save(wishlist);

                // 관심 매물 수 증가
                clothes.increaseWishlistCount();

                log.info("관심 매물 등록 완료 - userId: {}, clothesId: {}, wishlistId: {}",
                                userId, clothesId, savedWishlist.getWishlistId());

                return WishlistResponse.created(savedWishlist.getWishlistId(), clothesId);
        }

        /**
         * 관심 매물 취소
         *
         * @param userId    사용자 ID
         * @param clothesId 옷 ID
         * @return 취소 결과 응답
         */
        @Transactional
        public WishlistResponse removeWishlist(Integer userId, Integer clothesId) {
                // 사용자 조회
                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

                // 옷 조회
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("옷을 찾을 수 없습니다."));

                // 관심 매물 조회
                Wishlist wishlist = wishlistRepository.findByUserAndClothes(user, clothes)
                                .orElseThrow(() -> new ResourceNotFoundException("관심 매물로 등록되지 않은 옷입니다."));

                // 관심 매물 삭제
                wishlistRepository.delete(wishlist);

                // 관심 매물 수 감소
                clothes.decreaseWishlistCount();

                log.info("관심 매물 취소 완료 - userId: {}, clothesId: {}", userId, clothesId);

                return WishlistResponse.deleted(clothesId);
        }
}
