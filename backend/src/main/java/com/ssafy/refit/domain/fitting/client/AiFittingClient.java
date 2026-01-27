package com.ssafy.refit.domain.fitting.client;

import com.ssafy.refit.domain.fitting.dto.request.AiFittingRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

@Component
@RequiredArgsConstructor
public class AiFittingClient {

    private final WebClient aiWebClient;

    public String simulate(AiFittingRequest request) {

        return aiWebClient.post() // 포스트로 보낼것이다 나는
                .uri("/api/v1/fitting/simulate") // 이걸로
                .bodyValue(request)
                .retrieve()
                .bodyToMono(String.class)
                .block(); // 비동기 어떻게 함 모르겠다 냅다 동기
    }
}
