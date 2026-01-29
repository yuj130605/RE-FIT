package com.ssafy.refit.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;

@Configuration
public class WebClientConfig {

        @Value("${ai.server.url}")
        private String aiServerUrl;

        @Value("${ai.server.port}")
        private String aiServerPort;

        @Bean
        public WebClient aiWebClient() {
                return WebClient.builder()
                                .baseUrl(String.format("%s:%s", aiServerUrl, aiServerPort))
                                .clientConnector(
                                                new ReactorClientHttpConnector(
                                                                HttpClient.create()
                                                                                .responseTimeout(Duration
                                                                                                .ofSeconds(60))))
                                .build();
        }
}
