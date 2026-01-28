package com.ssafy.refit.domain.chat.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer{

// 나중에 시큐리티에 추가.
    // Swagger API 문서 접근 허용
//                    .requestMatchers("/swagger-ui/**", "/v3/api-docs/**").permitAll()
//    // WebSocket handshake endpoint (SockJS) 허용
//                    .requestMatchers("/ws/**", "/ws").permitAll()

//     웹소켓
//    implementation 'org.springframework.boot:spring-boot-starter-websocket'

    private final StompAuthChannelInterceptor stompAuthChannelInterceptor;

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(stompAuthChannelInterceptor);
    }

    /**
     * WebSocket 연결 엔드포인트
     * 클라이언트는 여기로 SockJS / WebSocket 연결
     */
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws") // 소켓 연결 url
                .setAllowedOriginPatterns("*") // 주소 확인
                .withSockJS();
    }

    /**
     * 메시지 브로커 설정
     *
     * /app   : 클라이언트 -> 서버
     * /topic : 서버 -> 클라이언트 (구독)
     */
    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic"); // 구독 url
        registry.setApplicationDestinationPrefixes("/app"); // prefix 정의
    }
}
