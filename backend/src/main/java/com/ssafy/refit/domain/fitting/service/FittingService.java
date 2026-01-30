package com.ssafy.refit.domain.fitting.service;

import com.ssafy.refit.domain.clothes.entity.Clothes;
import com.ssafy.refit.domain.clothes.repository.ClothesRepository;
import com.ssafy.refit.domain.client.AiClient;
import com.ssafy.refit.domain.client.dto.ClothingItem;
import com.ssafy.refit.domain.client.dto.AiFittingRequestDto;
import com.ssafy.refit.domain.client.dto.AiFittingResponseDto;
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
        private final AiClient aiClient;

        public FittingResponse simulate(int userId, List<Integer> clothesIds) {

                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                // Clothes 엔티티 조회
                List<Clothes> clothesList = clothesIds.stream()
                                .map(id -> clothesRepository.findById(id)
                                                .orElseThrow(() -> new IllegalArgumentException("의류를 찾을 수 없습니다. (ID: " + id + ")")))
                                .toList();

                // AI용 DTO로 변환
                List<ClothingItem> items = clothesList.stream()
                                .map(clothes -> new ClothingItem(
                                                clothes.getCategory().getCategory(),
                                                clothes.getImageUrl()))
                                .toList();

                // AI 서버 요청 DTO 생성
                AiFittingRequestDto aiRequest = new AiFittingRequestDto(
                                user.getAvatarUrl(), items);

                // AI 서버 호출
                AiFittingResponseDto aiResponse = aiClient.simulateFitting(aiRequest);

                // 응답 반환
                return new FittingResponse(aiResponse.getResultImageUrl());
        }

}
