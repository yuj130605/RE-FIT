package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.common.dto.PageResponse;
import com.ssafy.refit.common.exception.ForbiddenException;
import com.ssafy.refit.common.exception.ResourceNotFoundException;
import com.ssafy.refit.domain.clothes.dto.*;
import com.ssafy.refit.domain.auction.dto.AuctionCacheDto;
import com.ssafy.refit.domain.clothes.entity.AddedClothesImage;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.entity.ClothesStyle;
import com.ssafy.refit.domain.clothes.entity.SalesInfo;
import com.ssafy.refit.domain.clothes.repository.AddedClothesImageRepository;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.clothes.repository.ClothesStyleRepository;
import com.ssafy.refit.domain.clothes.repository.SalesInfoRepository;
import com.ssafy.refit.domain.auction.repository.BidsRepository;
import com.ssafy.refit.domain.clothes.repository.spec.ClothesSpecification;
import com.ssafy.refit.domain.clothes.repository.spec.ClothesStyleSpecification;
import com.ssafy.refit.domain.metadata.entity.Category;
import com.ssafy.refit.domain.metadata.entity.Style;
import com.ssafy.refit.domain.metadata.repository.CategoryRepository;
import com.ssafy.refit.domain.metadata.repository.StyleRepository;
import com.ssafy.refit.domain.trade.repository.TradeRepository;
import com.ssafy.refit.domain.trade.entity.TradeStatus;
import com.ssafy.refit.domain.metadata.util.ImageCompressUtil;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import com.ssafy.refit.domain.clothes.event.ClothesCreatedEvent;
import com.ssafy.refit.domain.clothes.event.ClothesUpdatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.util.unit.DataSize;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.IntStream;

/**
 * 의류 서비스 구현 클래스입니다.
 * 의류 등록, 조회, 수정, 삭제 등의 비즈니스 로직을 수행합니다.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@Slf4j
public class ClothesService {

        private static final int MAX_IMAGES = 10;

        @Value("${spring.servlet.multipart.max-file-size}")
        private DataSize maxFileSize;

        private final ImageStorageService imageStorageService;
        private final com.ssafy.refit.domain.auction.service.AuctionCacheService auctionCacheService;
        private final ClothesRepository clothesRepository;
        private final ClothesStyleRepository clothesStyleRepository;
        private final CategoryRepository categoryRepository;
        private final UserRepository userRepository;
        private final StyleRepository styleRepository;
        private final SalesInfoRepository salesInfoRepository;
        private final BidsRepository bidsRepository;
        private final TradeRepository tradeRepository;
        private final AddedClothesImageRepository addedClothesImageRepository;
        private final ApplicationEventPublisher eventPublisher;

        @Transactional
        public void registClothes(List<ClothesRegistRequest> requests, Integer userId) {
                User owner = userRepository.findById(userId)
                                .orElseThrow(() -> new ResourceNotFoundException("해당 사용자를 찾을 수 없습니다."));

                for (ClothesRegistRequest request : requests) {
                        short categoryId = request.getCategoryId();
                        Category category = categoryRepository.findById(categoryId)
                                        .orElseThrow(() -> new ResourceNotFoundException("해당 카테고리를 찾을 수 없습니다."));

                        MultipartFile image = request.getImage();
                        validateImageFile(image);

                        Clothes clothes = Clothes.builder()
                                        .owner(owner)
                                        .category(category)
                                        .productName(request.getProductName())
                                        .size(request.getSize())
                                        .purchasePrice(request.getPurchasedPrice())
                                        .purchasedAt(request.getPurchasedAt() != null
                                                        ? request.getPurchasedAt().atStartOfDay()
                                                        : null)
                                        .imageUrl("TEMP")
                                        .createdAt(LocalDateTime.now())
                                        .isPrivate(Boolean.TRUE.equals(request.getIsPrivate()))
                                        .build();

                        clothesRepository.saveAndFlush(clothes);

                        Integer clothesId = clothes.getClothesId();

                        try {
                                byte[] original = image.getBytes();
                                // 원본 이미지 압축 (긴축 1200px, 퀄리티 0.7)
                                byte[] compressed = ImageCompressUtil.compressToWebp(original, 1200, 0.7f);
                                // 썸네일 이미지 생성 (긴축 300px, 퀄리티 0.7)
                                byte[] thumbnail = ImageCompressUtil.compressToWebp(original, 300, 0.7f);

                                // 크기가 더 커지면 압축본 버리고 원본 사용
                                byte[] toStore = compressed.length < original.length ? compressed : original;

                                // 원본과 썸네일 함께 업로드
                                String[] urls = imageStorageService.uploadWithThumbnail(
                                                toStore, thumbnail, "clothes/" + clothesId + "/main", "webp");

                                // url 업데이트 (원본 URL만 저장)
                                clothes.updateImageUrl(urls[0]);

                        } catch (IOException e) {
                                throw new IllegalArgumentException("이미지 처리 중 오류가 발생했습니다.");
                        }

                        if (request.getStyleId() != null && !request.getStyleId().isEmpty()) {
                                List<Style> styles = styleRepository.findAllById(
                                                request.getStyleId().stream().map(Integer::shortValue).toList());

                                if (styles.size() != request.getStyleId().size()) {
                                        throw new IllegalArgumentException("존재하지 않는 styleId가 포함되어 있습니다.");
                                }

                                List<ClothesStyle> mappings = styles.stream()
                                                .map(style -> ClothesStyle.of(clothes, style))
                                                .toList();

                                clothesStyleRepository.saveAll(mappings);
                        }

                        // 판매 정보(SalesInfo) 요청이 있다면 생성
                        if (request.getPrice() != null
                                        || (request.getDescription() != null && !request.getDescription().isEmpty())) {
                                SalesInfo salesInfo = SalesInfo.builder()
                                                .clothes(clothes)
                                                .price(request.getPrice())
                                                .description(request.getDescription())
                                                .isBidding(false)
                                                .bidCount(0)
                                                .build();
                                salesInfoRepository.save(salesInfo);
                        }

                        // AI 분석 이벤트 발행 (트랜잭션 커밋 후 비동기 실행)
                        String majorCategory = category.getParent() != null
                                        ? category.getParent().getCategory()
                                        : category.getCategory();
                        String subCategory = category.getParent() != null
                                        ? category.getCategory()
                                        : null;

                        eventPublisher.publishEvent(new ClothesCreatedEvent(
                                        clothes.getClothesId(),
                                        clothes.getImageUrl(),
                                        majorCategory,
                                        subCategory,
                                        Boolean.TRUE.equals(clothes.getIsPrivate())));

                }
        }

        @Transactional
        public void updateClothes(Integer clothesId, ClothesUpdateRequest request, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 옷을 수정할 권한이 없습니다.");
                }

                Category category = clothes.getCategory();
                if (request.getCategoryId() != null) {
                        category = categoryRepository.findById(request.getCategoryId())
                                        .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 카테고리입니다."));
                }

                clothes.updateInfo(
                                request.getProductName(),
                                category,
                                request.getSize(),
                                request.getPurchasePrice(),
                                request.getPurchasedAt() != null ? request.getPurchasedAt().atStartOfDay() : null);

                // 이미지 변경
                MultipartFile image = request.getImage();
                if (image != null && !image.isEmpty()) {
                        validateImageFile(image);

                        try {
                                byte[] original = image.getBytes();
                                // 원본 이미지 압축 (긴축 1200px, 퀄리티 0.7)
                                byte[] compressed = ImageCompressUtil.compressToWebp(original, 1200, 0.7f);
                                // 썸네일 이미지 생성 (긴축 300px, 퀄리티 0.7)
                                byte[] thumbnail = ImageCompressUtil.compressToWebp(original, 300, 0.7f);

                                String oldUrl = clothes.getImageUrl();
                                // 기존 썸네일 URL 계산
                                String oldThumbnailUrl = oldUrl != null && !oldUrl.equals("TEMP")
                                                ? oldUrl.replace(".webp", "_thumbnail.webp")
                                                : null;

                                // 원본과 썸네일 함께 업로드
                                String[] urls = imageStorageService.uploadWithThumbnail(
                                                compressed, thumbnail, "clothes/" + clothesId + "/main", "webp");

                                // DB 업데이트 (원본 URL만 저장)
                                clothes.updateImageUrl(urls[0]);

                                // 커밋 성공 후에만 기존 파일 삭제 (원본 + 썸네일)
                                if (oldUrl != null && !oldUrl.equals("TEMP")) {
                                        final String urlToDelete = oldUrl;
                                        final String thumbnailToDelete = oldThumbnailUrl;
                                        org.springframework.transaction.support.TransactionSynchronizationManager
                                                        .registerSynchronization(
                                                                        new org.springframework.transaction.support.TransactionSynchronization() {
                                                                                @Override
                                                                                public void afterCommit() {
                                                                                        imageStorageService.deleteByUrl(
                                                                                                        urlToDelete);
                                                                                        if (thumbnailToDelete != null) {
                                                                                                imageStorageService
                                                                                                                .deleteByUrl(thumbnailToDelete);
                                                                                        }
                                                                                }
                                                                        });
                                }

                        } catch (IOException e) {
                                throw new IllegalArgumentException("이미지 처리 중 오류가 발생했습니다.");
                        }
                }

                // 스타일 변경 (null이면 빈 리스트로 처리하여 모든 스타일 삭제)
                List<Integer> styleIds = request.getStyleId() != null ? request.getStyleId() : List.of();
                updateStyles(clothes, styleIds);

                // AI 메타데이터 업데이트 이벤트 발행
                String majorCategory = null;
                String subCategory = null;
                if (category.getParent() != null) {
                        majorCategory = category.getParent().getCategory();
                        subCategory = category.getCategory();
                } else {
                        majorCategory = category.getCategory();
                }

                eventPublisher.publishEvent(ClothesUpdatedEvent.builder()
                                .clothesId(clothesId)
                                .price(request.getPurchasePrice())
                                .size(request.getSize())
                                .name(request.getProductName())
                                .category(majorCategory)
                                .subCategory(subCategory)
                                .build());
        }

        /**
         * 의류 정보와 판매 정보를 한 번에 수정
         *
         * @param clothesId 수정할 의류 ID
         * @param request   통합 수정 요청 DTO
         * @param userId    인증된 사용자 ID
         */
        @Transactional
        public void updateClothesAndSalesInfo(Integer clothesId, ClothesAndSalesInfoUpdateRequest request,
                        Integer userId) {
                // 1. 의류 정보 수정
                ClothesUpdateRequest clothesUpdate = new ClothesUpdateRequest(
                                request.getCategoryId(),
                                request.getImage(),
                                request.getProductName(),
                                request.getStyleId(),
                                request.getPurchasePrice(),
                                request.getPurchasedAt(),
                                request.getSize());
                updateClothes(clothesId, clothesUpdate, userId);

                // 2. 판매 정보 수정 (있는 경우만)
                if (request.getSalesPrice() != null || request.getSalesDescription() != null) {
                        SalesInfoUpdateRequest salesUpdate = new SalesInfoUpdateRequest(
                                        request.getSalesPrice(),
                                        request.getSalesDescription());
                        updateSalesInfo(clothesId, userId, salesUpdate);
                }
        }

        /**
         * 의류의 스타일 정보를 업데이트합니다.
         * 기존 스타일 매핑을 삭제하고, 새로운 스타일 목록으로 다시 저장합니다.
         *
         * @param clothes  스타일을 업데이트할 의류 엔티티
         * @param styleIds 새로 적용할 스타일 ID 리스트
         */
        private void updateStyles(Clothes clothes, List<Integer> styleIds) {

                // 1) 기존 매핑 전체 삭제
                clothesStyleRepository.deleteAllByClothes(clothes);

                // 2) 빈 리스트면 "스타일 전부 제거" 의미로 종료
                if (styleIds.isEmpty()) {
                        return;
                }

                // 3) styleId 유효성 검증 + 엔티티 조회
                List<Style> styles = styleRepository.findAllById(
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

        public PageResponse<ClothesFindAllResponse.ClothesItemResponse> findAllClothes(
                        String keyword,
                        Integer majorCategory,
                        Integer subCategory,
                        List<Integer> styleIds,
                        Integer minPrice,
                        Integer maxPrice,
                        boolean myClothes,
                        String sort,
                        String priceBasis,
                        String priceOrder,
                        Pageable pageable,
                        Integer userId) {
                Specification<Clothes> spec = ClothesSpecification.searchPublicClothes(
                                keyword, majorCategory, subCategory, styleIds,
                                minPrice, maxPrice, myClothes, userId, sort, priceBasis, priceOrder);

                Page<Clothes> clothesPage = clothesRepository.findAll(spec, pageable);

                log.info("====== 정렬 결과 TOP10 Clothes ======");
                log.info("검색 파라미터 → keyword={}, majorCategory={}, subCategory={}, sort={}, priceBasis={}, priceOrder={}",
                                keyword, majorCategory, subCategory, sort, priceBasis, priceOrder);

                List<Clothes> topList = clothesPage.getContent()
                                .stream()
                                .limit(10)
                                .toList();

                IntStream.range(0, topList.size())
                                .forEach(i -> {
                                        Clothes c = topList.get(i);

                                        Integer majorId = null;
                                        Integer subId = null;

                                        if (c.getCategory() != null) {
                                                subId = c.getCategory().getCategoryId().intValue();
                                                if (c.getCategory().getParent() != null) {
                                                        majorId = c.getCategory().getParent().getCategoryId()
                                                                        .intValue();
                                                }
                                        }

                                        log.info("count={}, clothesId={}, majorCategoryId={}, subCategoryId={}",
                                                        i + 1,
                                                        c.getClothesId(),
                                                        majorId,
                                                        subId);
                                });

                log.info("====================================");

                Page<ClothesFindAllResponse.ClothesItemResponse> itemPage = clothesPage.map(this::toClothesItem);

                return PageResponse.of(itemPage);
        }

        /**
         * 의류 엔티티를 목록 조회 응답용 DTO로 변환합니다.
         */
        private ClothesFindAllResponse.ClothesItemResponse toClothesItem(Clothes clothes) {
                SalesInfo salesInfo = clothes.getSalesInfos().stream()
                                .reduce((first, second) -> second)
                                .orElse(null);

                Integer currentBid = (salesInfo != null) ? salesInfo.getCurrentBid() : null;
                Integer bidCount = (salesInfo != null) ? salesInfo.getBidCount() : null;

                if (salesInfo != null && Boolean.TRUE.equals(salesInfo.getIsBidding())) {
                        AuctionCacheDto cached = auctionCacheService.getCachedAuctionInfo(clothes.getClothesId());
                        if (cached != null) {
                                currentBid = cached.getCurrentBid();
                                bidCount = cached.getBidCount();
                        }
                }

                LocalDateTime auctionEndAt = (salesInfo != null) ? salesInfo.getAuctionEndAt() : null;
                if (auctionEndAt != null) {
                        auctionEndAt = auctionEndAt.minusHours(9);
                }

                return ClothesFindAllResponse.ClothesItemResponse.builder()
                                .clothesId(clothes.getClothesId())
                                .imageUrl(clothes.getImageUrl())
                                .currentBid(currentBid)
                                .bidCount(bidCount)
                                .auctionEndAt(auctionEndAt)
                                .build();
        }

        /**
         * 특정 사용자의 옷 목록 조회 (본인/타인 구분)
         * - 본인: 공개 + 비공개 모두
         * - 타인: 공개만
         * 
         * @param targetUserId 조회할 사용자 ID
         * @param tokenUserId  인증된 사용자 ID (null 가능)
         * @param categoryIds  카테고리 필터
         * @param pageable     페이지네이션 정보
         * @return 옷 목록
         */
        public PageResponse<MyClothesFindAllResponse.ClothesItemResponse> findUserClothes(
                        Integer targetUserId,
                        String tokenUserId,
                        List<Integer> categoryIds,
                        Pageable pageable) {
                // 사용자 존재 확인
                User user = userRepository.findById(targetUserId)
                                .orElseThrow(() -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

                // 본인 여부 확인
                boolean isOwner = tokenUserId != null &&
                                tokenUserId.equals(targetUserId.toString());

                // 빈 리스트는 null로 변환
                List<Integer> categories = (categoryIds != null && !categoryIds.isEmpty()) ? categoryIds : null;

                Page<Clothes> clothesPage;

                if (isOwner) {
                        // 내 옷장: 공개+비공개 모두
                        if (categories == null) {
                                clothesPage = clothesRepository.findAllByOwner_UserId(
                                                targetUserId, pageable);
                        } else {
                                clothesPage = clothesRepository.findAllByOwner_UserIdAndCategory_CategoryIdIn(
                                                targetUserId, categories, pageable);
                        }
                } else {
                        // 타인 옷장: 공개만
                        clothesPage = clothesRepository.findPublicClothesByUser(
                                        targetUserId, categories, pageable);
                }

                Page<MyClothesFindAllResponse.ClothesItemResponse> itemPage = clothesPage
                                .map(this::toMyClothesItem);

                return PageResponse.of(itemPage);
        }

        @Transactional(readOnly = true)
        public ClothesAndSalesInfoDetailResponse findClothesDetail(Integer clothesId, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 옷입니다."));

                // 비공개 의류 접근 제어: 소유자가 아닌 경우 접근 차단
                if (Boolean.TRUE.equals(clothes.getIsPrivate())) {
                        boolean isOwner = userId != null && clothes.getOwner() != null
                                        && clothes.getOwner().getUserId().equals(userId);
                        if (!isOwner) {
                                throw new ForbiddenException("비공개 의류입니다.");
                        }
                }

                // 현재 거래 중인지 확인 (For UI Badge & Button Disable)
                boolean isTrading = validateNoActiveTrade(clothesId);

                Category category = clothes.getCategory();
                String majorCategory = null;
                String subCategory = null;

                if (category != null) {
                        if (category.getParent() != null) {
                                majorCategory = category.getParent().getCategory();
                                subCategory = category.getCategory();
                        } else {
                                majorCategory = category.getCategory();
                                subCategory = category.getCategory();
                        }
                }

                log.info("Major: " + majorCategory + ", Sub: " + subCategory);

                String thumbnail = clothes.getImageUrl();
                Integer wishlistCount = clothes.getWishlistCount();
                Boolean isPrivate = clothes.getIsPrivate();
                LocalDateTime createdAt = clothes.getCreatedAt();

                List<AddedImageDto> images = addedClothesImageRepository
                                .findAllByClothes_ClothesIdOrderByImageIdAsc(clothesId)
                                .stream()
                                .map(img -> AddedImageDto.builder()
                                                .imageId(img.getImageId())
                                                .imageUrl(img.getImageUrl())
                                                .build())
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

                Integer currentBid = (si != null) ? si.getCurrentBid() : null;
                Integer bidCount = (si != null) ? si.getBidCount() : null;
                Boolean isHighestBidder = null;

                // Redis 캐시에서 정보 조회 (최신성과 동시성 관리)
                if (si != null && Boolean.TRUE.equals(si.getIsBidding())) {
                        AuctionCacheDto cachedInfo = auctionCacheService.getCachedAuctionInfo(clothesId);
                        if (cachedInfo != null) {
                                currentBid = cachedInfo.getCurrentBid();
                                bidCount = cachedInfo.getBidCount();
                        }
                }

                // 입찰 인원 수 계산
                Integer bidderCount = (si != null && Boolean.TRUE.equals(si.getIsBidding()))
                                ? bidsRepository.countDistinctBidders(si.getSalesInfoId())
                                : 0;

                // 로그인한 유저라면 내가 최고가 입찰자인지 확인
                Boolean isOwner = null;
                if (userId != null) {
                        Integer topBidderId = auctionCacheService.getTopBidder(clothesId);
                        isHighestBidder = (topBidderId != null && topBidderId.equals(userId));

                        if (clothes.getOwner() != null) {
                                isOwner = clothes.getOwner().getUserId().equals(userId);
                        }
                }

                return ClothesAndSalesInfoDetailResponse.builder()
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
                                .currentBid(currentBid)
                                .minimumBid(si != null ? si.getMinimumBid() : null)
                                .bidCount(bidCount)
                                .bidderCount(bidderCount)
                                .auctionEndAt(si != null ? si.getAuctionEndAt() : null)
                                .isBidding(si != null && Boolean.TRUE.equals(si.getIsBidding()) ? 1 : 0)
                                .isHighestBidder(isHighestBidder)
                                .isOwner(isOwner)
                                .ownerId(clothes.getOwner() != null ? clothes.getOwner().getUserId() : null)
                                .isTrading(isTrading)
                                .isDeletable(Boolean.TRUE.equals(isOwner) && !validateNoActiveTrade(clothesId))
                                .build();
        }

        /**
         * 의류 엔티티를 내 옷 조회 응답용 DTO로 변환합니다.
         *
         * @param clothes 변환할 의류 엔티티
         * @return 내 옷 아이템 DTO
         */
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
                                                                .subCategory(clothes.getCategory().getCategory())
                                                                .build())
                                .size(clothes.getSize())
                                .productName(clothes.getProductName())
                                .purchasePrice(clothes.getPurchasePrice())
                                .style(styles)
                                .purchasedAt(clothes.getPurchasedAt())
                                .isPrivate(clothes.getIsPrivate())
                                .build();
        }

        @Transactional
        public void deleteClothes(Integer clothesId, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 옷을 삭제할 권한이 없습니다.");
                }

                if (validateNoActiveTrade(clothesId)) {
                        throw new IllegalArgumentException("거래 또는 경매 진행 중인 상품은 삭제할 수 없습니다.");
                }

                // 1. 거래 내역 삭제 (FK 제약조건 해결)
                tradeRepository.deleteAllByClothesId(clothesId);

                // 2. 추가 이미지 삭제
                addedClothesImageRepository.deleteAllByClothes_ClothesId(clothesId);

                // 3. 스타일 태그 삭제
                clothesStyleRepository.deleteAllByClothes_ClothesId(clothesId);

                // 4. 옷 삭제
                clothesRepository.deleteById(clothesId);
        }

        @Transactional
        public void toggleVisibility(Integer clothesId, Integer userId) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 옷에 대한 권한이 없습니다.");
                }

                Boolean current = clothes.getIsPrivate();
                clothes.changeVisibility(!current);

                eventPublisher.publishEvent(ClothesUpdatedEvent.builder()
                                .clothesId(clothesId)
                                .isPrivate(!current)
                                .build());
        }

        @Transactional
        public void updateSalesInfo(Integer clothesId, Integer userId, SalesInfoUpdateRequest request) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 옷입니다."));

                // 권한 체크
                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("권한이 없습니다.");
                }

                if (validateNoActiveTrade(clothesId)) {
                        throw new IllegalArgumentException("거래 또는 경매 진행 중인 상품은 판매 정보를 수정할 수 없습니다.");
                }

                // Upsert 로직: 있으면 수정, 없으면 생성
                SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothesId)
                                .orElse(null);

                if (salesInfo != null) {
                        // 수정
                        salesInfo.updateInfo(
                                        request.getPrice(),
                                        request.getDescription(),
                                        null);
                } else {
                        // Create
                        SalesInfo newInfo = SalesInfo.builder()
                                        .clothes(clothes)
                                        .price(request.getPrice())
                                        .description(request.getDescription())
                                        .isBidding(false)
                                        .bidCount(0)
                                        .build();
                        salesInfoRepository.save(newInfo);
                }

                // AI 메타데이터 업데이트 (가격)
                eventPublisher.publishEvent(ClothesUpdatedEvent.builder()
                                .clothesId(clothesId)
                                .price(request.getPrice())
                                .build());
        }

        private boolean validateNoActiveTrade(Integer clothesId) {
                // 거래 진행 중(TradeStatus.TRADING)이거나 경매 진행 중이면 true 반환
                boolean isTrading = tradeRepository.existsByClothesIdAndStatus(clothesId, TradeStatus.TRADING);
                if (isTrading)
                        return true;

                // 경매 진행 중 여부 확인 (시간 체크 제거: 경매 종료 후 거래 생성 전 gap 커버)
                SalesInfo salesInfo = salesInfoRepository.findByClothes_ClothesId(clothesId).orElse(null);
                return salesInfo != null && Boolean.TRUE.equals(salesInfo.getIsBidding());
        }

        @Transactional
        public void addImages(Integer clothesId, Integer userId, List<MultipartFile> images) {
                if (images == null || images.isEmpty()) {
                        throw new IllegalArgumentException("이미지는 최소 1장 이상 첨부해야 합니다.");
                }

                // 이미지 등록 개수 제한
                int existingCount = addedClothesImageRepository.findAllByClothes_ClothesId(clothesId).size();
                if (existingCount + images.size() > MAX_IMAGES) {
                        throw new IllegalArgumentException(
                                        "이미지는 누적 최대 " + MAX_IMAGES + "장까지 등록 가능합니다. (현재 " + existingCount + "장)");
                }

                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 옷입니다."));

                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("해당 옷에 대한 권한이 없습니다.");
                }

                List<AddedClothesImage> toSave = images.stream()
                                .map(file -> {
                                        // 파일 검증
                                        validateImageFile(file);

                                        try {
                                                byte[] original = file.getBytes();

                                                // 원본 이미지 압축 (긴축 1200px, 퀄리티 0.7)
                                                byte[] compressed = ImageCompressUtil.compressToWebp(original, 1200,
                                                                0.7f);
                                                // 썸네일 이미지 생성 (긴축 300px, 퀄리티 0.7)
                                                byte[] thumbnail = ImageCompressUtil.compressToWebp(original, 300,
                                                                0.7f);

                                                // 크기가 더 커지면 압축본 버리고 원본 사용
                                                byte[] toStore = compressed.length < original.length ? compressed
                                                                : original;

                                                // 원본과 썸네일 함께 업로드
                                                String[] urls = imageStorageService.uploadWithThumbnail(toStore,
                                                                thumbnail, "clothes/" + clothesId + "/added", "webp");

                                                // DB에 저장할 엔티티 생성 (원본 URL만 저장)
                                                return AddedClothesImage.builder()
                                                                .clothes(clothes)
                                                                .imageUrl(urls[0])
                                                                .build();

                                        } catch (IOException e) {
                                                throw new IllegalArgumentException("이미지 처리 중 오류가 발생했습니다.");
                                        }
                                })
                                .toList();

                addedClothesImageRepository.saveAll(toSave);
        }

        @Transactional(readOnly = false)
        public void createSalesInfo(Integer clothesId, Integer userId, SalesInfoCreateRequest request) {
                Clothes clothes = clothesRepository.findById(clothesId)
                                .orElseThrow(() -> new ResourceNotFoundException("존재하지 않는 옷입니다."));

                // 내 옷인지 권한 체크
                if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
                        throw new ForbiddenException("판매 정보를 생성할 권한이 없습니다.");
                }

                if (validateNoActiveTrade(clothesId)) {
                        throw new IllegalArgumentException("거래 중인 옷은 판매 정보를 생성할 수 없습니다.");
                }

                // 한 옷당 SalesInfo 1개만 허용한다면 중복 생성 방지
                if (salesInfoRepository.findByClothes_ClothesId(clothesId).isPresent()) {
                        throw new IllegalArgumentException("이미 판매 정보가 존재합니다.");
                }

                SalesInfo salesInfo = SalesInfo.builder()
                                .clothes(clothes)
                                .price(request.getPrice()) // null 가능
                                .description(request.getDescription()) // null 가능
                                .isBidding(false)
                                .currentBid(null) // 시작 시점에는 입찰 없음
                                .minimumBid(null)
                                .bidCount(0) // 기본값 0
                                .auctionEndAt(null)
                                .build();

                salesInfoRepository.save(salesInfo);
        }

        /**
         * 업로드된 이미지 파일의 유효성을 검사합니다.
         * 파일이 비어있는지, 크기 제한을 초과하는지, 지원하지 않는 형식인지 확인합니다.
         *
         * @param file 검사할 이미지 파일
         * @throws IllegalArgumentException 유효하지 않은 파일인 경우 발생
         */
        private void validateImageFile(MultipartFile file) {
                if (file == null || file.isEmpty()) {
                        throw new IllegalArgumentException("빈 파일이 포함되어 있습니다.");
                }

                if (file.getSize() > maxFileSize.toBytes()) {
                        throw new IllegalArgumentException("이미지 파일 크기는 " + maxFileSize.toMegabytes() + "MB 이하만 가능합니다.");
                }

                String contentType = file.getContentType();
                if (contentType == null || !(contentType.equals("image/jpeg") || contentType.equals("image/png")
                                || contentType.equals("image/webp"))) {
                        throw new IllegalArgumentException(
                                        "지원하지 않는 이미지 형식입니다. (jpeg/png/webp만 가능)");
                }
        }
}