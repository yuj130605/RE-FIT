package com.ssafy.refit.domain.clothes.service;

import com.ssafy.refit.domain.clothes.entity.AddedClothesImage;
import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.repository.AddedClothesImageRepository;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

/**
 * 의류 이미지 처리 관련 서비스 클래스입니다.
 * 추가 이미지 삭제, 대표 이미지 교체 등의 기능을 제공합니다.
 */
@Service
@RequiredArgsConstructor
public class ClothesImageService {

    private final ClothesRepository clothesRepository;
    private final AddedClothesImageRepository addedClothesImageRepository;
    private final ImageStorageService imageStorageService;

    /**
     * 등록된 추가 이미지를 삭제합니다.
     *
     * @param clothesId 의류 ID
     * @param imageId   삭제할 추가 이미지 ID
     * @param userId    요청한 사용자 ID
     */
    @Transactional
    public void deleteAddedImage(Integer clothesId, Long imageId, Integer userId) {
        Clothes clothes = clothesRepository.findById(clothesId)
                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

        if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "해당 옷에 대한 권한이 없습니다.");
        }

        AddedClothesImage added = addedClothesImageRepository
                .findByImageIdAndClothes_ClothesId(imageId, clothesId)
                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 추가 이미지입니다."));

        // 삭제할 파일 URL을 미리 저장
        String urlToDelete = added.getImageUrl();

        // DB 레코드 삭제
        addedClothesImageRepository.delete(added);

        // “커밋 성공 후” 실제 파일 삭제 예약
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                imageStorageService.deleteByUrl(urlToDelete);
            }
        });
    }

    /**
     * 대표 이미지와 추가 이미지를 서로 교체합니다.
     *
     * @param clothesId    의류 ID
     * @param addedImageId 대표 이미지로 설정할 추가 이미지 ID
     * @param userId       요청한 사용자 ID
     */
    @Transactional
    public void swapMainWithAdded(Integer clothesId, Long addedImageId, Integer userId) {
        Clothes clothes = clothesRepository.findById(clothesId)
                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 옷입니다."));

        if (clothes.getOwner() == null || !clothes.getOwner().getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "해당 옷에 대한 권한이 없습니다.");
        }

        AddedClothesImage added = addedClothesImageRepository
                .findByImageIdAndClothes_ClothesId(addedImageId, clothesId)
                .orElseThrow(() -> new EntityNotFoundException("존재하지 않는 추가 이미지입니다."));

        String currentMainUrl = clothes.getImageUrl();
        String currentAddedUrl = added.getImageUrl();

        // 파일 이동 (url 기준)
        // added -> main
        String newMainUrl = imageStorageService.moveByUrl(
                currentAddedUrl,
                "clothes/" + clothesId + "/main");

        // main -> added
        String newAddedUrl = imageStorageService.moveByUrl(
                currentMainUrl,
                "clothes/" + clothesId + "/added");

        // DB 업데이트
        clothes.updateImageUrl(newMainUrl);
        added.updateImageUrl(newAddedUrl); // AddedClothesImage에도 setter/메서드 필요
    }
}
