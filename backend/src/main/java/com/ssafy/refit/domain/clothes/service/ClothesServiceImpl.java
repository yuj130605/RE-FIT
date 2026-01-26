package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.domain.clothes.dto.*;
import com.ssafy.refit.domain.clothes.entity.AddedClothesImage;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.ClothesStyle;
import com.ssafy.refit.domain.clothes.dto.SalesInfoUpdateRequest;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.*;
import com.ssafy.refit.domain.clothes.repository.spec.ClothesSpecification;
import com.ssafy.refit.domain.clothes.repository.spec.ClothesStyleSpecification;
import com.ssafy.refit.domain.common.entity.Category;
import com.ssafy.refit.domain.common.entity.Style;
import com.ssafy.refit.domain.common.repository.CategoryRepository;
import com.ssafy.refit.domain.common.repository.StylesRepository;
import com.ssafy.refit.domain.common.util.ImageCompressUtil;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClothesServiceImpl implements ClothesService {

        private static final int MAX_IMAGES = 10;
        private static final long MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

        private final ImageStorageService imageStorageService;

        private final ClothesRepository clothesRepository;
        private final ClothesStyleRepository clothesStyleRepository;
        private final CategoryRepository categoryRepository;
        private final UserRepository userRepository;
        private final StylesRepository stylesRepository;
        private final SalesInfoRepository salesInfoRepository;
        private final AddedClothesImageRepository addedClothesImageRepository;

        @Override
        @Transactional
        public void registClothes(List<ClothesRegistRequest> requests, Integer userId) {
                User owner = userRepository.findById(userId)
                                .orElseThrow(() -> new EntityNotFoundException("User not found"));

                for (ClothesRegistRequest request : requests) {
                        short categoryId = request.getCategoryId();
                        Category category = categoryRepository.findById(categoryId)
                                        .orElseThrow(() -> new EntityNotFoundException("Category not found"));

                        MultipartFile image = request.getImage();
                        validateImageFile(image);

                        Clothes clothes = Clothes.builder()
                                        .owner(owner)
                                        .category(category)
                                        .productName(request.getProductName())
                                        .size(request.getSize())
                                        .purchasePrice(request.getPurchasedPrice())
                                        .purchasedAt(request.getPurchasedAt())
                                        .imageUrl("TEMP")
                                        .createdAt(LocalDateTime.now())
                                        .build();

                        clothesRepository.saveAndFlush(clothes);

                        Integer clothesId = clothes.getClothesId();

                        try {
                                byte[] original = image.getBytes();
                                // 압축
                                byte[] compressed = ImageCompressUtil.compressToJpeg(original, 1200, 0.8f);

                                // 크기가 더 커지면 압축본 버리고 원본 사용
                                byte[] toStore = compressed.length < original.length ? compressed : original;

                                // 실제 파일 저장
                                String url = imageStorageService.upload(toStore, "clothes/" + clothesId + "/main",
                                                "jpg");

                                // url 업데이트
                                clothes.updateImageUrl(url);

                        } catch (IOException e) {
                                throw new ResponseStatusException(
                                                HttpStatus.BAD_REQUEST,
                                                "이미지 처리 중 오류가 발생했습니다.");
                        }

                        if (request.getStyleId() != null && !request.getStyleId().isEmpty()) {
                                List<Style> styles = stylesRepository.findAllById(
                                                request.getStyleId().stream().map(Integer::shortValue).toList());

                                if (styles.size() != request.getStyleId().size()) {
                                        throw new IllegalArgumentException("존재하지 않는 styleId가 포함되어 있습니다.");
                                }

                                List<ClothesStyle> mappings = styles.stream()
                                                .map(style -> ClothesStyle.of(clothes, style))
                                                .toList();

                                clothesStyleRepository.saveAll(mappings);
                        }
                }
        }

        @Override
        @Transactional
        public void updateClothes(Integer clothesId, ClothesUpdateRequest request, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "해당 옷을 수정할 권한이 없습니다.");
                }

                Category category = clothes.getCategory();
                if (request.getCategoryId() != null) {
                        category = categoryRepository.findById(request.getCategoryId())
                                        .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 카테고리입니다."));
                }

                clothes.updateInfo(
                                request.getProductName(),
                                category,
                                request.getSize(),
                                request.getPurchasePrice(),
                                request.getPurchasedAt());

                // 이미지 변경
                MultipartFile image = request.getImage();
                if (image != null && !image.isEmpty()) {
                        validateImageFile(image);

                        try {
                                byte[] original = image.getBytes();
                                byte[] compressed = ImageCompressUtil.compressToJpeg(original, 1200, 0.8f);

                                String oldUrl = clothes.getImageUrl();
                                String newUrl = imageStorageService.upload(compressed, "clothes/" + clothesId + "/main",
                                                "jpg");

                                // DB 업데이트
                                clothes.updateImageUrl(newUrl);

                                // 커밋 성공 후에만 기존 파일 삭제
                                if (oldUrl != null && !oldUrl.equals("TEMP")) {
                                        org.springframework.transaction.support.TransactionSynchronizationManager
                                                        .registerSynchronization(
                                                                        new org.springframework.transaction.support.TransactionSynchronization() {
                                                                                @Override
                                                                                public void afterCommit() {
                                                                                        imageStorageService.deleteByUrl(
                                                                                                        oldUrl);
                                                                                }
                                                                        });
                                }

                        } catch (IOException e) {
                                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "이미지 처리 중 오류가 발생했습니다.");
                        }
                }

                // 스타일 변경
                if (request.getStyleId() != null) {
                        updateStyles(clothes, request.getStyleId());
                }
        }

        private void updateStyles(Clothes clothes, List<Integer> styleIds) {

                // 1) 기존 매핑 전체 삭제
                clothesStyleRepository.deleteAllByClothes(clothes);

                // 2) 빈 리스트면 "스타일 전부 제거" 의미로 종료
                if (styleIds.isEmpty()) {
                        return;
                }

                // 3) styleId 유효성 검증 + 엔티티 조회
                List<Style> styles = stylesRepository.findAllById(
                                styleIds.stream().map(Integer::shortValue).toList());

                if (styles.size() != styleIds.size()) {
                        throw new IllegalArgumentException("존재하지 않는 styleId가 포함되어 있습니다.");
                }

                // 4) 새 매핑 생성 후 저장
                List<ClothesStyle> mappings = styles.stream()
                                .map(style -> ClothesStyle.of(clothes, style))
                                .toList();

                clothesStyleRepository.saveAll(mappings);
        }

        @Override
        public ClothesFindAllResponse findAllClothes(
                        String keyword,
                        Integer majorCategory,
                        Integer subCategory,
                        List<Integer> styleIds,
                        Integer minPrice,
                        Integer maxPrice,
                        boolean myClothes,
                        Pageable pageable,
                        Integer userId

        ) {
                Specification<Clothes> spec = ClothesSpecification.searchPublicClothes(
                                keyword, majorCategory, subCategory, styleIds,
                                minPrice, maxPrice,
                                myClothes, userId);

                Page<Clothes> clothesPage = clothesRepository.findAll(spec, pageable);

                List<ClothesFindAllResponse.ClothesItemResponse> items = clothesPage.getContent().stream()
                                .map(this::toClothesItem)
                                .toList();

                return ClothesFindAllResponse.builder()
                                .items(items)
                                .currentPage(clothesPage.getNumber() + 1)
                                .itemLimit(clothesPage.getSize())
                                .totalItems((int) clothesPage.getTotalElements())
                                .totalPages(clothesPage.getTotalPages())
                                .build();
        }

        private ClothesFindAllResponse.ClothesItemResponse toClothesItem(Clothes clothes) {

                List<String> styles = clothesStyleRepository.findByClothes_ClothesId(clothes.getClothesId()).stream()
                                .map(cs -> cs.getStyle().getStyle())
                                .toList();

                return ClothesFindAllResponse.ClothesItemResponse.builder()
                                .clothesId(clothes.getClothesId())
                                .imageUrl(clothes.getImageUrl())
                                .category(
                                                ClothesFindAllResponse.CategoryResponse.builder()
                                                                .majorCategory(
                                                                                clothes.getCategory()
                                                                                                .getParent() != null
                                                                                                                ? clothes.getCategory()
                                                                                                                                .getParent()
                                                                                                                                .getCategory()
                                                                                                                : null)
                                                                .subCategory(clothes.getCategory().getCategory())
                                                                .build())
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

        @Override
        @Transactional(readOnly = true)
        public ClothesDetailResponse findClothesDetail(Integer clothesId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                Category sub = clothes.getCategory();
                Category major = (sub != null) ? sub.getParent() : null;

                String subCategory = (sub != null) ? sub.getCategory() : null;
                String majorCategory = (major != null) ? major.getCategory() : null;

                String thumbnail = clothes.getImageUrl();
                Integer wishlistCount = clothes.getWishlistCount();
                Integer isPrivate = Boolean.TRUE.equals(clothes.getIsPrivate()) ? 1 : 0;
                LocalDateTime createdAt = clothes.getCreatedAt();

                List<String> images = addedClothesImageRepository
                                .findAllByClothes_ClothesIdOrderByImageIdAsc(clothesId)
                                .stream()
                                .map(AddedClothesImage::getImageUrl)
                                .toList();
                if (images.isEmpty())
                        images = null;

                List<String> styles = clothesStyleRepository
                                // 지금 조회 중인 clothesId에 연결된 스타일만 find
                                .findAll(ClothesStyleSpecification.byClothesId(clothesId))
                                .stream()
                                .map(cs -> cs.getStyle().getStyle())
                                .distinct()
                                .toList();
                if (styles.isEmpty())
                        styles = null;

                SalesInfo si = salesInfoRepository.findByClothes_ClothesId(clothesId).orElse(null);

                return ClothesDetailResponse.builder()
                                // 필수
                                .thumbnail(thumbnail)
                                .majorCategory(majorCategory)
                                .subCategory(subCategory)
                                .wishlistCount(wishlistCount)
                                .isPrivate(isPrivate)
                                .createdAt(createdAt)

                                // null 가능
                                .images(images)
                                .productName(clothes.getProductName())
                                .size(clothes.getSize())
                                .purchasePrice(clothes.getPurchasePrice())
                                .purchasedAt(clothes.getPurchasedAt())
                                .styles(styles)

                                // null 가능
                                .price(si != null ? si.getPrice() : null)
                                .description(si != null ? si.getDescription() : null)
                                .currentBid(si != null ? si.getCurrentBid() : null)
                                .minimumBid(si != null ? si.getMinimumBid() : null)
                                .bidCount(si != null ? si.getBidCount() : null)
                                .auctionEndAt(si != null ? si.getAuctionEndAt() : null)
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

        @Override
        @Transactional
        public void deleteClothes(Integer clothesId, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "해당 옷을 삭제할 권한이 없습니다.");
                }

                clothesRepository.deleteById(clothesId);
        }

        @Override
        @Transactional
        public void toggleVisibility(Integer clothesId, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "해당 옷에 대한 권한이 없습니다.");
                }

                Boolean current = clothes.getIsPrivate();
                clothes.changeVisibility(!current);
        }

        @Override
        @Transactional
        public void updateSaleInfo(Integer salesInfoId, Integer userId, SalesInfoUpdateRequest request) {
                SalesInfo salesInfo = salesInfoRepository.findById(salesInfoId)
                                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 판매정보입니다."));

                Clothes clothes = clothesRepository.findById(salesInfo.getClothes().getClothesId())
                                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "수정할 권한이 없습니다.");
                }

                salesInfo.updateInfo(
                                request.getPrice(),
                                request.getDescription(),
                                request.getMinimumBid(),
                                request.getAuctionEndAt());
                System.out.println("request.getPrice() : " + request.getPrice());
                System.out.println("request.getDescription() : " + request.getDescription());
                System.out.println("request.getMinimumBid() : " + request.getMinimumBid());
                System.out.println("request.getAuctionEndAt() : " + request.getAuctionEndAt());

        }

        @Override
        @Transactional
        public void addImages(Integer clothesId, Integer userId, List<MultipartFile> images) {
                if (images == null || images.isEmpty()) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "이미지는 최소 1장 이상 첨부해야 합니다.");
                }

                // 이미지 등록 개수 제한
                int existingCount = addedClothesImageRepository.findAllByClothes_ClothesId(clothesId).size();
                if (existingCount + images.size() > MAX_IMAGES) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                                        "이미지는 누적 최대 " + MAX_IMAGES + "장까지 등록 가능합니다. (현재 " + existingCount + "장)");
                }

                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "해당 옷에 대한 권한이 없습니다.");
                }

                List<AddedClothesImage> toSave = images.stream()
                                .map(file -> {
                                        // 파일 검증
                                        validateImageFile(file);

                                        try {
                                                byte[] original = file.getBytes();

                                                // 압축
                                                byte[] compressed = ImageCompressUtil.compressToJpeg(original, 1200,
                                                                0.8f);

                                                // 크기가 더 커지면 압축본 버리고 원본 사용
                                                byte[] toStore = compressed.length < original.length ? compressed
                                                                : original;

                                                // 실제 파일 저장
                                                String url = imageStorageService.upload(toStore,
                                                                "clothes/" + clothesId + "/added", "jpg");

                                                // DB에 저장할 엔티티 생성
                                                return AddedClothesImage.builder()
                                                                .clothes(clothes)
                                                                .imageUrl(url)
                                                                .build();

                                        } catch (IOException e) {
                                                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                                                                "이미지 처리 중 오류가 발생했습니다.");
                                        }
                                })
                                .toList();

                addedClothesImageRepository.saveAll(toSave);
        }

        @Override
        @Transactional(readOnly = false)
        public void createSalesInfo(Integer clothesId, Integer userId, SalesInfoCreateRequest request) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

                // 내 옷인지 권한 체크
                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "판매 정보를 생성할 권한이 없습니다.");
                }

                // (권장) 한 옷당 SalesInfo 1개만 허용한다면 중복 생성 방지
                if (salesInfoRepository.findByClothes_ClothesId(clothesId).isPresent()) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 판매 정보가 존재합니다.");
                }

                SalesInfo salesInfo = SalesInfo.builder()
                                .clothes(clothes)
                                .price(request.getPrice()) // null 가능
                                .description(request.getDescription()) // null 가능
                                .isBidding(false) // 기본: 즉시거래(경매 아님)
                                .currentBid(null) // 경매 기능 붙기 전이라 null
                                .minimumBid(null)
                                .bidCount(0) // 기본값 0
                                .auctionEndAt(null)
                                .build();

                salesInfoRepository.save(salesInfo);
        }

        private void validateImageFile(MultipartFile file) {
                if (file == null || file.isEmpty()) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "빈 파일이 포함되어 있습니다.");
                }

                if (file.getSize() > MAX_FILE_SIZE) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "이미지 파일 크기는 5MB 이하만 가능합니다.");
                }

                String contentType = file.getContentType();
                if (contentType == null || !(contentType.equals("image/jpeg") || contentType.equals("image/png")
                                || contentType.equals("image/webp"))) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                                        "지원하지 않는 이미지 형식입니다. (jpeg/png/webp만 가능)");
                }
        }
}