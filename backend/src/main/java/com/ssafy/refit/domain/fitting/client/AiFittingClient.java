package com.ssafy.refit.domain.fitting.client;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.refit.domain.fitting.dto.request.AiFittingRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

@Component
@Slf4j
@RequiredArgsConstructor
public class AiFittingClient {

    private final WebClient aiWebClient;

    public String simulate(AiFittingRequest request) {


        ObjectMapper objectMapper = new ObjectMapper();

        try {
            log.info("AI REQUEST = {}"
                    , objectMapper.writeValueAsString(request));
        } catch (JsonProcessingException e) {
            log.warn("AI REQUEST JSON 변환 실패", e);
        }

        return aiWebClient.post() // 포스트로 보낼것이다 나는
                .uri("/api/v1/fitting/simulate") // 이걸로
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .bodyValue(request)
                .retrieve()
                .bodyToMono(String.class)
                .block(); // 비동기 어떻게 함 모르겠다 냅다 동기
    }
}
