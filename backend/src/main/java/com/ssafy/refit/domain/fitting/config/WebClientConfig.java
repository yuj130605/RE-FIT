package com.ssafy.refit.domain.fitting.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;

@Configuration
public class WebClientConfig {

    @Bean
    public WebClient aiWebClient() {
        return WebClient.builder()
                .baseUrl("http://localhost:8000") // AI 서버 주소 라는데 우리 주소 뭐임
                .clientConnector( // 뭔지 모르겠는데, ai 응답 안할때 대비
                        new ReactorClientHttpConnector(
                                HttpClient.create()
                                        .responseTimeout(Duration.ofSeconds(60)) // 60초 뒤에 멈춰라
                        )
                )
                .build();
    }
}
