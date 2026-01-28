package com.ssafy.refit.domain.fitting.service;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.fitting.client.AiFittingClient;
import com.ssafy.refit.domain.fitting.dto.clothingItem;
import com.ssafy.refit.domain.fitting.dto.request.AiFittingRequest;
import com.ssafy.refit.domain.fitting.dto.response.AiFittingResponse;
import com.ssafy.refit.domain.fitting.dto.response.FittingResponse;
import com.ssafy.refit.domain.user.entity.User;
import com.ssafy.refit.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class FittingService {

    private final UserRepository userRepository;
    private final ClothesRepository clothesRepository;
    private final AiFittingClient aiFittingClient;

    public FittingResponse simulate(int userId, List<Integer> clothesIds) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("유저 없음"));

        // Clothes 엔티티 조회
        List<Clothes> clothesList = clothesIds.stream()
                .map(id -> clothesRepository.findById(id)
                        .orElseThrow(() -> new IllegalArgumentException("옷 없음: " + id)))
                .toList();

        // AI용 DTO로 변환
        List<clothingItem> items = clothesList.stream()
                .map(clothes -> new clothingItem(
                        clothes.getCategory().getCategory(),
                        clothes.getImageUrl()
                ))
                .toList();

        // AI 서버 요청 DTO 생성
        AiFittingRequest aiRequest = new AiFittingRequest(
                user.getAvatarUrl()
              , items
        );

        // AI 서버 호출
        AiFittingResponse aiResponse = aiFittingClient.simulate(aiRequest);

        // 응답 반환
        return new FittingResponse(aiResponse.getResultImageUrl());
    }

}
