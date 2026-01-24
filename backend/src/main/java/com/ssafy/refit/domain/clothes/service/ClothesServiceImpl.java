package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.domain.clothes.dto.ClothesFindAllResponse;
import com.ssafy.refit.domain.clothes.dto.MyClothesFindAllResponse;
import com.ssafy.refit.domain.clothes.dto.ClothesRegistRequest;
import com.ssafy.refit.domain.clothes.dto.ClothesUpdateRequest;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.ClothesStyle;
import com.ssafy.refit.domain.clothes.repository.*;
import com.ssafy.refit.domain.common.entity.Category;
import com.ssafy.refit.domain.common.entity.Style;
import com.ssafy.refit.domain.user.entity.User;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClothesServiceImpl implements ClothesService {

        private final ClothesRepository clothesRepository;
        private final ClothesStyleRepository clothesStyleRepository;
        private final CategoryRepositoryTmp categoryRepositoryTmp;
        private final UserRepositoryTmp userRepositoryTmp;
        private final StylesRepositoryTmp stylesRepositoryTmp;

        @Override
        @Transactional
        public void registClothes(ClothesRegistRequest request, Integer userId) {
                User owner = userRepositoryTmp.findById(userId)
                        .orElseThrow(() -> new EntityNotFoundException("User not found"));

                short categoryId = request.getCategoryId();
                Category category = categoryRepositoryTmp.findById(categoryId)
                        .orElseThrow(() -> new EntityNotFoundException("Category not found"));

                String productName = (request.getProductName() == null || request.getProductName().isBlank())
                        ? "미지정"
                        : request.getProductName();

                String size = (request.getSize() == null || request.getSize().isBlank())
                        ? "FREE"
                        : request.getSize();

                Clothes clothes = Clothes.builder()
                        .owner(owner)
                        .category(category)
                        .productName(productName)
                        .size(size)
                        .purchasePrice(request.getPurchasePrice())
                        .purchasedAt(request.getPurchasedAt())
                        .imageUrl(request.getImageUrl())
                        .createdAt(LocalDateTime.now())
                        .build();

                Clothes saved = clothesRepository.save(clothes);

                if (request.getStyleId() != null && !request.getStyleId().isEmpty()) {
                        List<Style> styles = stylesRepositoryTmp.findAllById(
                                request.getStyleId().stream().map(Integer::shortValue).toList()
                        );

                        if (styles.size() != request.getStyleId().size()) {
                                throw new IllegalArgumentException("존재하지 않는 styleId가 포함되어 있습니다.");
                        }

                        List<ClothesStyle> mappings = styles.stream()
                                .map(style -> ClothesStyle.of(clothes, style))
                                .toList();

                        clothesStyleRepository.saveAll(mappings);
                }
        }

        @Override
        @Transactional
        public void updateClothes(Integer clothesId, ClothesUpdateRequest request, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                        .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || clothes.getOwner().getUserId().equals(userId)) {
                        throw new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "해당 옷을 삭제할 권한이 없습니다.");
                }

                Category category = categoryRepositoryTmp.findById(request.getCategoryId())
                        .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 카테고리입니다."));

                clothes.updateInfo(
                        request.getProductName(),
                        category,
                        request.getSize(),
                        request.getPurchasePrice(),
                        request.getPurchasedAt(),
                        request.getImageUrl()
                );
        }

        @Override
        public ClothesFindAllResponse findAllClothes() {
                // 공개된 옷만 조회 (is_private = 0)
//                List<Clothes> clothesList = clothesRepository.findAllByIsPrivate(0);
                List<Clothes> clothesList = clothesRepository.findAll();

                List<ClothesFindAllResponse.ClothesItemResponse> items = clothesList.stream()
                        .map(this::toClothesItem)
                        .toList();

                return ClothesFindAllResponse.builder()
                        .items(items)
                        .totalItems((int) clothesList.size())
                        .build();
        }

        private ClothesFindAllResponse.ClothesItemResponse toClothesItem(Clothes clothes) {

                List<String> styles =
                        clothesStyleRepository.findByClothes_ClothesId(clothes.getClothesId()).stream()
                                .map(cs -> cs.getStyle().getStyle())
                                .toList();

                return ClothesFindAllResponse.ClothesItemResponse.builder()
                        .clothesId(clothes.getClothesId())
                        .imageUrl(clothes.getImageUrl())
                        .category(
                                ClothesFindAllResponse.CategoryResponse.builder()
                                        .majorCategory(
                                                clothes.getCategory().getParent() != null
                                                        ? clothes.getCategory().getParent().getCategory()
                                                        : null)
                                        .subCategory(clothes.getCategory().getCategory())
                                        .build()
                        )
                        .size(clothes.getSize())
                        .productName(clothes.getProductName())
                        .purchasePrice(clothes.getPurchasePrice())
                        .style(styles)
                        .purchasedAt(clothes.getPurchasedAt())
                        .build();
        }


        @Override
        public MyClothesFindAllResponse findAllMyClothes(Integer userId, Pageable pageable) {
                Page<Clothes> clothesPage = clothesRepository.findAllByOwner_UserId(userId, pageable);

                List<MyClothesFindAllResponse.ClothesItemResponse> items = clothesPage.getContent().stream()
                                .map(this::toMyClothesItem)
                                .toList();

                return MyClothesFindAllResponse.builder()
                                .items(items)
                                .currentPage(clothesPage.getNumber() + 1)
                                .itemLimit(clothesPage.getSize())
                                .totalItems((int) clothesPage.getTotalElements())
                                .totalPages(clothesPage.getTotalPages())
                                .build();
        }

        private MyClothesFindAllResponse.ClothesItemResponse toMyClothesItem(Clothes clothes) {
                List<String> styles = clothesStyleRepository.findByClothes_ClothesId(clothes.getClothesId()).stream()
                                .map(cs -> cs.getStyle().getStyle())
                                .toList();

                return MyClothesFindAllResponse.ClothesItemResponse.builder()
                                .clothesId(clothes.getClothesId())
                                .imageUrl(clothes.getImageUrl())
                                .category(
                                                MyClothesFindAllResponse.CategoryResponse.builder()
                                                                .majorCategory(
                                                                                clothes.getCategory()
                                                                                                .getParent() != null
                                                                                                                ? clothes.getCategory()
                                                                                                                                .getParent()
                                                                                                                                .getCategory()
                                                                                                                : null)
                                                                .subCategory(
                                                                                clothes.getCategory().getCategory())
                                                                .build())
                                .size(clothes.getSize())
                                .productName(clothes.getProductName())
                                .purchasePrice(clothes.getPurchasePrice())
                                .style(styles)
                                .purchasedAt(clothes.getPurchasedAt())
                                // .isPrivate(clothes.getIsPrivate())
                                .isPrivate(0) // TODO: is_private 컬럼 생성 후 위 주석 해제 및 이 라인 삭제
                                .build();
        }

//        @Override
//        public MyClothesFindAllResponse.ClothesItemResponse findClothesDetail(Integer clothesId) {
//
//                return null;
//        }

        @Override
        @Transactional
        public void deleteClothes(Integer clothesId, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                        .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || clothes.getOwner().getUserId().equals(userId)) {
                        throw new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "해당 옷을 삭제할 권한이 없습니다.");
                }

                clothesRepository.deleteById(clothesId);
        }
}